import { NextResponse } from "next/server";

import { requireOperatorFromCookies } from "@/lib/dmca/operator";
import {
  addWatchTerm,
  deleteWatchTerm,
  getPrimaryCreator,
  listWatchTerms,
} from "@/lib/dmca/store";

export async function GET() {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const creator = await getPrimaryCreator();
  if (!creator) {
    return NextResponse.json({ terms: [] });
  }
  const terms = await listWatchTerms(creator.id);
  return NextResponse.json({ terms });
}

export async function POST(req: Request) {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const creator = await getPrimaryCreator();
  if (!creator) {
    return NextResponse.json({ error: "no_creator" }, { status: 400 });
  }

  const body = (await req.json().catch(() => null)) as { term?: string } | null;
  if (!body?.term?.trim()) {
    return NextResponse.json({ error: "missing_term" }, { status: 400 });
  }

  try {
    const term = await addWatchTerm(creator.id, body.term);
    return NextResponse.json({ term });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "error" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: Request) {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const body = (await req.json().catch(() => null)) as { id?: string } | null;
  if (!body?.id) {
    return NextResponse.json({ error: "missing_id" }, { status: 400 });
  }

  try {
    await deleteWatchTerm(body.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "error" },
      { status: 500 },
    );
  }
}
