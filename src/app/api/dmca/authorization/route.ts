import { NextResponse } from "next/server";

import { buildAuthorizationLetter } from "@/lib/dmca/authorization";
import { requireOperatorFromCookies } from "@/lib/dmca/operator";
import { getPrimaryCreator } from "@/lib/dmca/store";

export async function GET() {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const creator = await getPrimaryCreator();
  if (!creator) {
    return NextResponse.json({ error: "no_creator" }, { status: 400 });
  }

  const markdown = buildAuthorizationLetter(creator);
  return new NextResponse(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="dmca-authorization-${creator.stage_name.replace(/\s+/g, "-").toLowerCase()}.md"`,
    },
  });
}
