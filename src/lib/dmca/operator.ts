import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

export const DMCA_OPERATOR_COOKIE = "dmca_operator";

export function getOperatorToken(): string | null {
  const token = process.env.OPERATOR_TOKEN?.trim();
  return token || null;
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i += 1) {
    out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return out === 0;
}

export function isOperatorUnlocked(req: NextRequest): boolean {
  const expected = getOperatorToken();
  if (!expected) return false;
  const cookie = req.cookies.get(DMCA_OPERATOR_COOKIE)?.value;
  if (!cookie) return false;
  return timingSafeEqual(cookie, expected);
}

export function isDmcaPublicPath(pathname: string): boolean {
  return pathname === "/tools/dmca" || pathname === "/api/dmca/unlock";
}

export function isDmcaProtectedPath(pathname: string): boolean {
  if (pathname === "/tools/dmca" || pathname.startsWith("/tools/dmca/")) {
    return !isDmcaPublicPath(pathname);
  }
  if (pathname.startsWith("/api/dmca")) {
    return pathname !== "/api/dmca/unlock";
  }
  return false;
}

/** Server Components / Route Handlers: verify operator cookie. */
export async function requireOperatorFromCookies(): Promise<
  { ok: true } | { ok: false; response: NextResponse }
> {
  const expected = getOperatorToken();
  if (!expected) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "operator_token_not_configured" },
        { status: 503 },
      ),
    };
  }

  const jar = await cookies();
  const cookie = jar.get(DMCA_OPERATOR_COOKIE)?.value;
  if (!cookie || !timingSafeEqual(cookie, expected)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "unauthorized" }, { status: 401 }),
    };
  }

  return { ok: true };
}

export function requireOperatorFromRequest(
  req: NextRequest | Request,
): { ok: true } | { ok: false; response: NextResponse } {
  const expected = getOperatorToken();
  if (!expected) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "operator_token_not_configured" },
        { status: 503 },
      ),
    };
  }

  let cookie: string | undefined;
  if ("cookies" in req && typeof req.cookies?.get === "function") {
    cookie = req.cookies.get(DMCA_OPERATOR_COOKIE)?.value;
  } else {
    const header = req.headers.get("cookie") ?? "";
    const match = header.match(
      new RegExp(`(?:^|;\\s*)${DMCA_OPERATOR_COOKIE}=([^;]*)`),
    );
    cookie = match?.[1] ? decodeURIComponent(match[1]) : undefined;
  }

  if (!cookie || !timingSafeEqual(cookie, expected)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "unauthorized" }, { status: 401 }),
    };
  }

  return { ok: true };
}
