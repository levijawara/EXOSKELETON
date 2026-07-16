import "server-only";

import { chunkSites, SITE_ALLOWLIST } from "@/lib/dmca/sites";
import { addDetections, listWatchTerms } from "@/lib/dmca/store";
import { rateLimit } from "@/lib/security/rateLimit";

type CseItem = {
  link?: string;
  title?: string;
};

type CseResponse = {
  items?: CseItem[];
  error?: { message?: string };
};

export function cseConfigured(): boolean {
  return !!(
    process.env.GOOGLE_CSE_ID?.trim() &&
    process.env.GOOGLE_CSE_API_KEY?.trim()
  );
}

async function searchCse(query: string): Promise<CseItem[]> {
  const cx = process.env.GOOGLE_CSE_ID!.trim();
  const key = process.env.GOOGLE_CSE_API_KEY!.trim();
  const url = new URL("https://www.googleapis.com/customsearch/v1");
  url.searchParams.set("key", key);
  url.searchParams.set("cx", cx);
  url.searchParams.set("q", query);
  url.searchParams.set("num", "10");

  const res = await fetch(url.toString(), { next: { revalidate: 0 } });
  const json = (await res.json()) as CseResponse;
  if (!res.ok) {
    throw new Error(json.error?.message || `CSE HTTP ${res.status}`);
  }
  return json.items ?? [];
}

export async function runDetectionScan(creatorId: string): Promise<{
  queries: number;
  inserted: number;
  skipped: number;
  errors: string[];
}> {
  if (!cseConfigured()) {
    throw new Error("cse_not_configured");
  }

  const limit = rateLimit({
    key: `dmca-scan:${creatorId}`,
    limit: 3,
    windowMs: 60_000,
  });
  if (!limit.ok) {
    throw new Error("rate_limited");
  }

  const terms = await listWatchTerms(creatorId);
  if (terms.length === 0) {
    throw new Error("no_watch_terms");
  }

  const siteChunks = chunkSites(SITE_ALLOWLIST, 6);
  let queries = 0;
  let inserted = 0;
  let skipped = 0;
  const errors: string[] = [];
  const titles: Record<string, string> = {};
  const urls: string[] = [];

  for (const term of terms) {
    for (const chunk of siteChunks) {
      const siteFilter = chunk.map((d) => `site:${d}`).join(" OR ");
      const query = `"${term.term}" (${siteFilter})`;
      queries += 1;
      try {
        const items = await searchCse(query);
        for (const item of items) {
          if (!item.link) continue;
          urls.push(item.link);
          if (item.title) titles[item.link] = item.title;
        }
      } catch (err) {
        errors.push(
          err instanceof Error ? err.message : "unknown_cse_error",
        );
      }
    }
  }

  if (urls.length > 0) {
    const result = await addDetections({
      creatorId,
      urls: [...new Set(urls)],
      source: "cse",
      titles,
    });
    inserted = result.inserted;
    skipped = result.skipped;
  }

  return { queries, inserted, skipped, errors };
}
