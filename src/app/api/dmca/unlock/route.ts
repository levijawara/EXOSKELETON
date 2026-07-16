import { NextResponse } from "next/server";

import {
  DMCA_OPERATOR_COOKIE,
  getOperatorToken,
  timingSafeEqual,
} from "@/lib/dmca/operator";
import { rateLimit } from "@/lib/security/rateLimit";

export async function POST(req: Request) {
  const expected = getOperatorToken();
  if (!expected) {
    return NextResponse.json(
      { error: "operator_token_not_configured" },
      { status: 503 },
    );
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = rateLimit({
    key: `dmca-unlock:${ip}`,
    limit: 10,
    windowMs: 15 * 60_000,
  });
  if (!limit.ok) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const body = (await req.json().catch(() => null)) as { token?: string } | null;
  const token = body?.token?.trim() ?? "";
  if (!token || !timingSafeEqual(token, expected)) {
    return NextResponse.json({ error: "invalid_token" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(DMCA_OPERATOR_COOKIE, expected, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(DMCA_OPERATOR_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
