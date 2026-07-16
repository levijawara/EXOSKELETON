import type { DmcaCreator, DmcaDetection } from "@/lib/dmca/types";

export function buildNoticeSubject(
  creator: DmcaCreator,
  detection: DmcaDetection,
): string {
  return `DMCA Takedown Notice — Unauthorized Distribution of Copyrighted Work (${creator.stage_name}) — ${detection.host}`;
}

export function buildNoticeBody(
  creator: DmcaCreator,
  detection: DmcaDetection,
): string {
  const copyrightOwner = creator.legal_name?.trim() || creator.stage_name;
  const today = new Date().toISOString().slice(0, 10);

  return `DMCA NOTICE OF COPYRIGHT INFRINGEMENT

Date: ${today}

To Whom It May Concern / Designated DMCA Agent:

I am the authorized agent of the copyright owner identified below. I am writing to notify you of copyright infringement occurring on or via your service, pursuant to 17 U.S.C. § 512(c).

1. Copyright owner
   Name / stage name: ${copyrightOwner}
   Professional / stage name: ${creator.stage_name}

2. Authorized agent (sender)
   Name: ${creator.agent_name}
   Email: ${creator.agent_email}
   Address: ${creator.agent_address}

3. Description of the copyrighted work
   Original adult / creative audiovisual or still photographic content created by and exclusively owned by ${copyrightOwner} (including content published on the owner's authorized platforms). The infringing material is an unauthorized copy or derivative of that work.

4. Location of the infringing material
   URL: ${detection.url}
   Host: ${detection.host}
${detection.title ? `   Listed title/description: ${detection.title}` : ""}

5. Contact information for the complaining party
   ${creator.agent_name}
   ${creator.agent_email}
   ${creator.agent_address}

6. Good-faith statement
   I have a good faith belief that use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law.

7. Accuracy / perjury statement
   The information in this notification is accurate, and under penalty of perjury, I am authorized to act on behalf of the owner of an exclusive right that is allegedly infringed.

8. Requested action
   Please remove or disable access to the infringing material at the URL above promptly, and confirm in writing when that action has been completed.

Signature (electronic):
${creator.agent_name}
Authorized Agent for ${copyrightOwner}
${creator.agent_email}
`;
}

export function buildMailtoHref(notice: {
  recipient: string | null;
  subject: string;
  body: string;
}): string {
  const to = notice.recipient?.trim() || "";
  const params = new URLSearchParams({
    subject: notice.subject,
    body: notice.body,
  });
  return `mailto:${to}?${params.toString()}`;
}
