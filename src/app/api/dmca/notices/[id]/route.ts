import { NextResponse } from "next/server";

import { requireOperatorFromCookies } from "@/lib/dmca/operator";
import {
  confirmNotice,
  getNotice,
  markNoticeSent,
  updateNoticeStatus,
} from "@/lib/dmca/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const { id } = await ctx.params;
  const notice = await getNotice(id);
  if (!notice) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ notice });
}

export async function POST(req: Request, ctx: Ctx) {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const { id } = await ctx.params;
  const body = (await req.json().catch(() => null)) as {
    action?: "confirm" | "sent" | "escalate" | "resolve";
    perjury_confirmed?: boolean;
  } | null;

  try {
    if (body?.action === "confirm") {
      if (!body.perjury_confirmed) {
        return NextResponse.json(
          { error: "perjury_confirmation_required" },
          { status: 400 },
        );
      }
      const notice = await confirmNotice(id);
      return NextResponse.json({ notice });
    }

    if (body?.action === "sent") {
      const notice = await markNoticeSent(id);
      return NextResponse.json({ notice });
    }

    if (body?.action === "escalate") {
      const notice = await updateNoticeStatus(id, "escalated");
      return NextResponse.json({ notice });
    }

    if (body?.action === "resolve") {
      const notice = await updateNoticeStatus(id, "resolved");
      return NextResponse.json({ notice });
    }

    return NextResponse.json({ error: "invalid_action" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "error";
    const status = message === "not_found" ? 404 : message === "invalid_status" ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
