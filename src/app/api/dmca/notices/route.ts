import { NextResponse } from "next/server";

import {
  buildNoticeBody,
  buildNoticeSubject,
} from "@/lib/dmca/noticeTemplate";
import { requireOperatorFromCookies } from "@/lib/dmca/operator";
import {
  createNotice,
  getDetection,
  getPrimaryCreator,
  listNotices,
} from "@/lib/dmca/store";

export async function GET() {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const creator = await getPrimaryCreator();
  if (!creator) return NextResponse.json({ notices: [] });
  const notices = await listNotices(creator.id);
  return NextResponse.json({ notices });
}

export async function POST(req: Request) {
  const gate = await requireOperatorFromCookies();
  if (!gate.ok) return gate.response;

  const creator = await getPrimaryCreator();
  if (!creator) {
    return NextResponse.json({ error: "no_creator" }, { status: 400 });
  }

  const body = (await req.json().catch(() => null)) as {
    detection_id?: string;
    recipient?: string | null;
  } | null;

  if (!body?.detection_id) {
    return NextResponse.json({ error: "missing_detection_id" }, { status: 400 });
  }

  const detection = await getDetection(body.detection_id);
  if (!detection || detection.creator_id !== creator.id) {
    return NextResponse.json({ error: "detection_not_found" }, { status: 404 });
  }

  try {
    const notice = await createNotice({
      creatorId: creator.id,
      detectionId: detection.id,
      subject: buildNoticeSubject(creator, detection),
      body: buildNoticeBody(creator, detection),
      recipient: body.recipient ?? null,
    });
    return NextResponse.json({ notice });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "error" },
      { status: 500 },
    );
  }
}
