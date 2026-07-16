export type DmcaCreator = {
  id: string;
  stage_name: string;
  legal_name: string | null;
  aliases: string[];
  agent_name: string;
  agent_email: string;
  agent_address: string;
  authorization_signed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DmcaWatchTerm = {
  id: string;
  creator_id: string;
  term: string;
  created_at: string;
};

export type DetectionSource = "manual" | "cse" | "probe";
export type DetectionStatus = "new" | "queued" | "dismissed";

export type DmcaDetection = {
  id: string;
  creator_id: string;
  url: string;
  host: string;
  title: string | null;
  source: DetectionSource;
  status: DetectionStatus;
  screenshot_path: string | null;
  detected_at: string;
  created_at: string;
};

export type NoticeStatus =
  | "draft"
  | "confirmed"
  | "sent"
  | "escalated"
  | "resolved";

export type DmcaNotice = {
  id: string;
  creator_id: string;
  detection_id: string;
  subject: string;
  body: string;
  recipient: string | null;
  status: NoticeStatus;
  confirmed_at: string | null;
  sent_at: string | null;
  follow_up_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DmcaEvent = {
  id: string;
  action: string;
  notice_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type DmcaOverview = {
  creator: DmcaCreator | null;
  watchTermCount: number;
  detectionsNew: number;
  noticesDraft: number;
  noticesConfirmed: number;
  noticesSent: number;
  authorizationSigned: boolean;
};
