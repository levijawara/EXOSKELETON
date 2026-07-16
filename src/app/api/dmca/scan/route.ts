import { NextResponse } from "next/server";

import { requireOperatorFromCookies } from "@/lib/dmca/operator";
import { runDetectionScan } from "@/lib/dmca/scan";
import { getPrimaryCreator } from "@/lib/dmca/store";

export async function POST() {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const creator = await getPrimaryCreator();
  if (!creator) {
    return NextResponse.json({ error: "no_creator" }, { status: 400 });
  }

  try {
    const result = await runDetectionScan(creator.id);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "error";
    const status =
      message === "cse_not_configured"
        ? 503
        : message === "rate_limited"
          ? 429
          : message === "no_watch_terms"
            ? 400
            : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
