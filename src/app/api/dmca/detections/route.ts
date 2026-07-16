import { NextResponse } from "next/server";

import { requireOperatorFromCookies } from "@/lib/dmca/operator";
import {
  addDetections,
  getPrimaryCreator,
  listDetections,
  parseUrlList,
  updateDetectionStatus,
} from "@/lib/dmca/store";

export async function GET() {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const creator = await getPrimaryCreator();
  if (!creator) return NextResponse.json({ detections: [] });
  const detections = await listDetections(creator.id);
  return NextResponse.json({ detections });
}

export async function POST(req: Request) {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const creator = await getPrimaryCreator();
  if (!creator) {
    return NextResponse.json({ error: "no_creator" }, { status: 400 });
  }

  const body = (await req.json().catch(() => null)) as {
    text?: string;
    urls?: string[];
  } | null;

  const urls = body?.urls?.length
    ? body.urls
    : parseUrlList(body?.text ?? "");

  if (urls.length === 0) {
    return NextResponse.json({ error: "no_urls" }, { status: 400 });
  }

  try {
    const result = await addDetections({
      creatorId: creator.id,
      urls,
      source: "manual",
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "error" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const body = (await req.json().catch(() => null)) as {
    id?: string;
    status?: "new" | "queued" | "dismissed";
  } | null;

  if (!body?.id || !body.status) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  try {
    const detection = await updateDetectionStatus(body.id, body.status);
    return NextResponse.json({ detection });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "error" },
      { status: 500 },
    );
  }
}
