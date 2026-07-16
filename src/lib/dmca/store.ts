import "server-only";

import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";

import type {
  DetectionSource,
  DetectionStatus,
  DmcaCreator,
  DmcaDetection,
  DmcaEvent,
  DmcaNotice,
  DmcaOverview,
  DmcaWatchTerm,
  NoticeStatus,
} from "@/lib/dmca/types";

type LocalDb = {
  creators: DmcaCreator[];
  watch_terms: DmcaWatchTerm[];
  detections: DmcaDetection[];
  notices: DmcaNotice[];
  events: DmcaEvent[];
};

function nowIso() {
  return new Date().toISOString();
}

function isLocalStoreEnabled(): boolean {
  const flag = process.env.DMCA_LOCAL_STORE?.trim().toLowerCase();
  if (flag && ["1", "true", "yes", "on"].includes(flag)) return true;
  const hasSupabase =
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !!process.env.SUPABASE_SERVICE_ROLE_KEY;
  return !hasSupabase;
}

function dataPath() {
  return path.join(process.cwd(), ".data", "dmca.json");
}

async function readLocal(): Promise<LocalDb> {
  const file = dataPath();
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as LocalDb;
  } catch {
    return {
      creators: [],
      watch_terms: [],
      detections: [],
      notices: [],
      events: [],
    };
  }
}

async function writeLocal(db: LocalDb) {
  const file = dataPath();
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(db, null, 2), "utf8");
}

function hostFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "unknown";
  }
}

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const u = new URL(withProto);
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

export function parseUrlList(text: string): string[] {
  const parts = text.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
  const urls: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const n = normalizeUrl(part);
    if (!n || seen.has(n)) continue;
    seen.add(n);
    urls.push(n);
  }
  return urls;
}

async function logEvent(
  action: string,
  noticeId: string | null,
  metadata: Record<string, unknown> = {},
) {
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    db.events.push({
      id: randomUUID(),
      action,
      notice_id: noticeId,
      metadata,
      created_at: nowIso(),
    });
    await writeLocal(db);
    return;
  }

  const supabase = createSupabaseAdminClient();
  await supabase.from("dmca_events").insert({
    action,
    notice_id: noticeId,
    metadata,
  });
}

export async function getOverview(): Promise<DmcaOverview> {
  const creator = await getPrimaryCreator();
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    const cid = creator?.id;
    return {
      creator,
      watchTermCount: cid
        ? db.watch_terms.filter((t) => t.creator_id === cid).length
        : 0,
      detectionsNew: cid
        ? db.detections.filter((d) => d.creator_id === cid && d.status === "new")
            .length
        : 0,
      noticesDraft: cid
        ? db.notices.filter((n) => n.creator_id === cid && n.status === "draft")
            .length
        : 0,
      noticesConfirmed: cid
        ? db.notices.filter(
            (n) => n.creator_id === cid && n.status === "confirmed",
          ).length
        : 0,
      noticesSent: cid
        ? db.notices.filter((n) => n.creator_id === cid && n.status === "sent")
            .length
        : 0,
      authorizationSigned: !!creator?.authorization_signed_at,
    };
  }

  const supabase = createSupabaseAdminClient();
  if (!creator) {
    return {
      creator: null,
      watchTermCount: 0,
      detectionsNew: 0,
      noticesDraft: 0,
      noticesConfirmed: 0,
      noticesSent: 0,
      authorizationSigned: false,
    };
  }

  const [terms, dets, drafts, confirmed, sent] = await Promise.all([
    supabase
      .from("dmca_watch_terms")
      .select("id", { count: "exact", head: true })
      .eq("creator_id", creator.id),
    supabase
      .from("dmca_detections")
      .select("id", { count: "exact", head: true })
      .eq("creator_id", creator.id)
      .eq("status", "new"),
    supabase
      .from("dmca_notices")
      .select("id", { count: "exact", head: true })
      .eq("creator_id", creator.id)
      .eq("status", "draft"),
    supabase
      .from("dmca_notices")
      .select("id", { count: "exact", head: true })
      .eq("creator_id", creator.id)
      .eq("status", "confirmed"),
    supabase
      .from("dmca_notices")
      .select("id", { count: "exact", head: true })
      .eq("creator_id", creator.id)
      .eq("status", "sent"),
  ]);

  return {
    creator,
    watchTermCount: terms.count ?? 0,
    detectionsNew: dets.count ?? 0,
    noticesDraft: drafts.count ?? 0,
    noticesConfirmed: confirmed.count ?? 0,
    noticesSent: sent.count ?? 0,
    authorizationSigned: !!creator.authorization_signed_at,
  };
}

export async function getPrimaryCreator(): Promise<DmcaCreator | null> {
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    return db.creators[0] ?? null;
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_creators")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data as DmcaCreator | null) ?? null;
}

export async function upsertCreator(input: {
  stage_name: string;
  legal_name?: string | null;
  aliases?: string[];
  agent_name: string;
  agent_email: string;
  agent_address: string;
  authorization_signed_at?: string | null;
}): Promise<DmcaCreator> {
  const existing = await getPrimaryCreator();
  const ts = nowIso();

  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    if (existing) {
      const updated: DmcaCreator = {
        ...existing,
        stage_name: input.stage_name,
        legal_name: input.legal_name ?? null,
        aliases: input.aliases ?? [],
        agent_name: input.agent_name,
        agent_email: input.agent_email,
        agent_address: input.agent_address,
        authorization_signed_at:
          input.authorization_signed_at !== undefined
            ? input.authorization_signed_at
            : existing.authorization_signed_at,
        updated_at: ts,
      };
      db.creators = [updated];
      await writeLocal(db);
      return updated;
    }
    const created: DmcaCreator = {
      id: randomUUID(),
      stage_name: input.stage_name,
      legal_name: input.legal_name ?? null,
      aliases: input.aliases ?? [],
      agent_name: input.agent_name,
      agent_email: input.agent_email,
      agent_address: input.agent_address,
      authorization_signed_at: input.authorization_signed_at ?? null,
      created_at: ts,
      updated_at: ts,
    };
    db.creators = [created];
    await writeLocal(db);
    return created;
  }

  const supabase = createSupabaseAdminClient();
  if (existing) {
    const { data, error } = await supabase
      .from("dmca_creators")
      .update({
        stage_name: input.stage_name,
        legal_name: input.legal_name ?? null,
        aliases: input.aliases ?? [],
        agent_name: input.agent_name,
        agent_email: input.agent_email,
        agent_address: input.agent_address,
        authorization_signed_at:
          input.authorization_signed_at !== undefined
            ? input.authorization_signed_at
            : existing.authorization_signed_at,
        updated_at: ts,
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) throw error;
    return data as DmcaCreator;
  }

  const { data, error } = await supabase
    .from("dmca_creators")
    .insert({
      stage_name: input.stage_name,
      legal_name: input.legal_name ?? null,
      aliases: input.aliases ?? [],
      agent_name: input.agent_name,
      agent_email: input.agent_email,
      agent_address: input.agent_address,
      authorization_signed_at: input.authorization_signed_at ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as DmcaCreator;
}

export async function listWatchTerms(
  creatorId: string,
): Promise<DmcaWatchTerm[]> {
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    return db.watch_terms.filter((t) => t.creator_id === creatorId);
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_watch_terms")
    .select("*")
    .eq("creator_id", creatorId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data as DmcaWatchTerm[]) ?? [];
}

export async function addWatchTerm(
  creatorId: string,
  term: string,
): Promise<DmcaWatchTerm> {
  const cleaned = term.trim();
  if (!cleaned) throw new Error("empty_term");

  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    const existing = db.watch_terms.find(
      (t) =>
        t.creator_id === creatorId &&
        t.term.toLowerCase() === cleaned.toLowerCase(),
    );
    if (existing) return existing;
    const row: DmcaWatchTerm = {
      id: randomUUID(),
      creator_id: creatorId,
      term: cleaned,
      created_at: nowIso(),
    };
    db.watch_terms.push(row);
    await writeLocal(db);
    return row;
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_watch_terms")
    .upsert(
      { creator_id: creatorId, term: cleaned },
      { onConflict: "creator_id,term" },
    )
    .select("*")
    .single();
  if (error) throw error;
  return data as DmcaWatchTerm;
}

export async function deleteWatchTerm(id: string): Promise<void> {
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    db.watch_terms = db.watch_terms.filter((t) => t.id !== id);
    await writeLocal(db);
    return;
  }
  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.from("dmca_watch_terms").delete().eq("id", id);
  if (error) throw error;
}

export async function listDetections(
  creatorId: string,
): Promise<DmcaDetection[]> {
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    return db.detections
      .filter((d) => d.creator_id === creatorId)
      .sort((a, b) => b.detected_at.localeCompare(a.detected_at));
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_detections")
    .select("*")
    .eq("creator_id", creatorId)
    .order("detected_at", { ascending: false });
  if (error) throw error;
  return (data as DmcaDetection[]) ?? [];
}

export async function addDetections(input: {
  creatorId: string;
  urls: string[];
  source: DetectionSource;
  titles?: Record<string, string>;
}): Promise<{ inserted: number; skipped: number }> {
  let inserted = 0;
  let skipped = 0;
  const ts = nowIso();

  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    const existing = new Set(
      db.detections
        .filter((d) => d.creator_id === input.creatorId)
        .map((d) => d.url),
    );
    for (const url of input.urls) {
      if (existing.has(url)) {
        skipped += 1;
        continue;
      }
      db.detections.push({
        id: randomUUID(),
        creator_id: input.creatorId,
        url,
        host: hostFromUrl(url),
        title: input.titles?.[url] ?? null,
        source: input.source,
        status: "new",
        screenshot_path: null,
        detected_at: ts,
        created_at: ts,
      });
      existing.add(url);
      inserted += 1;
    }
    await writeLocal(db);
    return { inserted, skipped };
  }

  const supabase = createSupabaseAdminClient();
  for (const url of input.urls) {
    const { error } = await supabase.from("dmca_detections").upsert(
      {
        creator_id: input.creatorId,
        url,
        host: hostFromUrl(url),
        title: input.titles?.[url] ?? null,
        source: input.source,
        status: "new",
        detected_at: ts,
      },
      { onConflict: "creator_id,url", ignoreDuplicates: true },
    );
    if (error) {
      if (error.code === "23505") skipped += 1;
      else throw error;
    } else {
      inserted += 1;
    }
  }
  return { inserted, skipped };
}

export async function updateDetectionStatus(
  id: string,
  status: DetectionStatus,
): Promise<DmcaDetection> {
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    const row = db.detections.find((d) => d.id === id);
    if (!row) throw new Error("not_found");
    row.status = status;
    await writeLocal(db);
    return row;
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_detections")
    .update({ status })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as DmcaDetection;
}

export async function getDetection(
  id: string,
): Promise<DmcaDetection | null> {
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    return db.detections.find((d) => d.id === id) ?? null;
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_detections")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as DmcaDetection | null) ?? null;
}

export async function listNotices(creatorId: string): Promise<DmcaNotice[]> {
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    return db.notices
      .filter((n) => n.creator_id === creatorId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_notices")
    .select("*")
    .eq("creator_id", creatorId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as DmcaNotice[]) ?? [];
}

export async function getNotice(id: string): Promise<DmcaNotice | null> {
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    return db.notices.find((n) => n.id === id) ?? null;
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_notices")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return (data as DmcaNotice | null) ?? null;
}

export async function createNotice(input: {
  creatorId: string;
  detectionId: string;
  subject: string;
  body: string;
  recipient?: string | null;
}): Promise<DmcaNotice> {
  const ts = nowIso();
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    const existing = db.notices.find(
      (n) => n.detection_id === input.detectionId && n.status !== "resolved",
    );
    if (existing) return existing;

    const row: DmcaNotice = {
      id: randomUUID(),
      creator_id: input.creatorId,
      detection_id: input.detectionId,
      subject: input.subject,
      body: input.body,
      recipient: input.recipient ?? null,
      status: "draft",
      confirmed_at: null,
      sent_at: null,
      follow_up_at: null,
      created_at: ts,
      updated_at: ts,
    };
    db.notices.push(row);
    const det = db.detections.find((d) => d.id === input.detectionId);
    if (det) det.status = "queued";
    await writeLocal(db);
    await logEvent("notice.created", row.id, { detection_id: input.detectionId });
    return row;
  }

  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_notices")
    .insert({
      creator_id: input.creatorId,
      detection_id: input.detectionId,
      subject: input.subject,
      body: input.body,
      recipient: input.recipient ?? null,
      status: "draft",
    })
    .select("*")
    .single();
  if (error) throw error;
  await supabase
    .from("dmca_detections")
    .update({ status: "queued" })
    .eq("id", input.detectionId);
  await logEvent("notice.created", (data as DmcaNotice).id, {
    detection_id: input.detectionId,
  });
  return data as DmcaNotice;
}

export async function confirmNotice(id: string): Promise<DmcaNotice> {
  const ts = nowIso();
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    const row = db.notices.find((n) => n.id === id);
    if (!row) throw new Error("not_found");
    if (row.status !== "draft") throw new Error("invalid_status");
    row.status = "confirmed";
    row.confirmed_at = ts;
    row.updated_at = ts;
    await writeLocal(db);
    await logEvent("notice.confirmed", id, {});
    return row;
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_notices")
    .update({
      status: "confirmed",
      confirmed_at: ts,
      updated_at: ts,
    })
    .eq("id", id)
    .eq("status", "draft")
    .select("*")
    .single();
  if (error) throw error;
  await logEvent("notice.confirmed", id, {});
  return data as DmcaNotice;
}

export async function markNoticeSent(id: string): Promise<DmcaNotice> {
  const ts = nowIso();
  const followUp = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    const row = db.notices.find((n) => n.id === id);
    if (!row) throw new Error("not_found");
    if (row.status !== "confirmed" && row.status !== "sent") {
      throw new Error("invalid_status");
    }
    row.status = "sent";
    row.sent_at = ts;
    row.follow_up_at = followUp;
    row.updated_at = ts;
    await writeLocal(db);
    await logEvent("notice.sent", id, { follow_up_at: followUp });
    return row;
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_notices")
    .update({
      status: "sent",
      sent_at: ts,
      follow_up_at: followUp,
      updated_at: ts,
    })
    .eq("id", id)
    .in("status", ["confirmed", "sent"])
    .select("*")
    .single();
  if (error) throw error;
  await logEvent("notice.sent", id, { follow_up_at: followUp });
  return data as DmcaNotice;
}

export async function updateNoticeStatus(
  id: string,
  status: NoticeStatus,
): Promise<DmcaNotice> {
  const ts = nowIso();
  if (isLocalStoreEnabled()) {
    const db = await readLocal();
    const row = db.notices.find((n) => n.id === id);
    if (!row) throw new Error("not_found");
    row.status = status;
    row.updated_at = ts;
    await writeLocal(db);
    await logEvent("notice.status", id, { status });
    return row;
  }
  const supabase = createSupabaseAdminClient();
  const { data, error } = await supabase
    .from("dmca_notices")
    .update({ status, updated_at: ts })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  await logEvent("notice.status", id, { status });
  return data as DmcaNotice;
}

export function isLocalDmcaStore(): boolean {
  return isLocalStoreEnabled();
}
