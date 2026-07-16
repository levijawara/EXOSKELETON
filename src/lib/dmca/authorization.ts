import type { DmcaCreator } from "@/lib/dmca/types";

export function buildAuthorizationLetter(creator: DmcaCreator): string {
  const owner = creator.legal_name?.trim() || creator.stage_name;
  const signed = creator.authorization_signed_at
    ? creator.authorization_signed_at.slice(0, 10)
    : "[DATE]";

  return `# Authorization to Act as DMCA Agent

**Date:** ${signed}

**Copyright Owner:** ${owner}  
**Stage / professional name:** ${creator.stage_name}

I, **${owner}**, am the owner of the copyright(s) in the original creative works I create and publish (including photographs, videos, and related audiovisual content).

I hereby authorize **${creator.agent_name}** ("Agent") to act on my behalf for the purpose of enforcing my copyrights under the Digital Millennium Copyright Act (17 U.S.C. § 512), including without limitation:

1. Searching for unauthorized copies of my copyrighted works;
2. Preparing and sending DMCA takedown notices and related correspondence to online service providers, hosts, and search engines;
3. Requesting removal, disabling of access, and deindexing of infringing URLs;
4. Receiving confirmations and follow-up communications regarding such notices.

Agent's contact information for notices:

- Name: ${creator.agent_name}
- Email: ${creator.agent_email}
- Address: ${creator.agent_address}

This authorization remains in effect until revoked by me in writing.

---

**Copyright Owner signature**

Signature: _______________________________  
Printed name: ${owner}  
Date: ${signed}

---

**Agent acknowledgment**

I, ${creator.agent_name}, accept this authorization and will only submit DMCA notices for works owned by the copyright owner named above, and only after human review of each notice.

Signature: _______________________________  
Date: _______________
`;
}
