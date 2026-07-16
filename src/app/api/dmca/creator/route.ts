import { NextResponse } from "next/server";

import { requireOperatorFromCookies } from "@/lib/dmca/operator";
import { getOverview, getPrimaryCreator, upsertCreator } from "@/lib/dmca/store";

export async function GET() {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  try {
    const overview = await getOverview();
    return NextResponse.json({ overview });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "error" },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request) {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const body = (await req.json().catch(() => null)) as {
    stage_name?: string;
    legal_name?: string | null;
    aliases?: string[];
    agent_name?: string;
    agent_email?: string;
    agent_address?: string;
    authorization_signed_at?: string | null;
  } | null;

  if (
    !body?.stage_name?.trim() ||
    !body.agent_name?.trim() ||
    !body.agent_email?.trim() ||
    !body.agent_address?.trim()
  ) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  try {
    const creator = await upsertCreator({
      stage_name: body.stage_name.trim(),
      legal_name: body.legal_name?.trim() || null,
      aliases: Array.isArray(body.aliases)
        ? body.aliases.map((a) => a.trim()).filter(Boolean)
        : [],
      agent_name: body.agent_name.trim(),
      agent_email: body.agent_email.trim(),
      agent_address: body.agent_address.trim(),
      authorization_signed_at: body.authorization_signed_at ?? null,
    });
    return NextResponse.json({ creator });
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

  const existing = await getPrimaryCreator();
  if (!existing) {
    return NextResponse.json({ error: "no_creator" }, { status: 404 });
  }

  const body = (await req.json().catch(() => null)) as {
    authorization_signed_at?: string | null;
  } | null;

  try {
    const creator = await upsertCreator({
      stage_name: existing.stage_name,
      legal_name: existing.legal_name,
      aliases: existing.aliases,
      agent_name: existing.agent_name,
      agent_email: existing.agent_email,
      agent_address: existing.agent_address,
      authorization_signed_at:
        body?.authorization_signed_at !== undefined
          ? body.authorization_signed_at
          : existing.authorization_signed_at,
    });
    return NextResponse.json({ creator });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "error" },
      { status: 500 },
    );
  }
}
