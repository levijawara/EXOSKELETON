/**
 * Domains commonly used for leaked adult content aggregators / tube mirrors.
 * Used as `site:` filters for Google CSE scans. Edit freely.
 */
export const SITE_ALLOWLIST: string[] = [
  "pornhub.com",
  "xvideos.com",
  "xnxx.com",
  "spankbang.com",
  "xhamster.com",
  "redtube.com",
  "youporn.com",
  "tube8.com",
  "eporner.com",
  "hqporner.com",
  "sxyprn.com",
  "doodstream.com",
  "streamtape.com",
  "cyberdrop.me",
  "bunkr.si",
  "bunkr.ru",
  "coomer.su",
  "coomer.party",
  "kemono.su",
  "simpcity.su",
  "thotsbay.com",
  "leakedmodels.com",
  "faponic.com",
  "thothub.tv",
];

/** Chunk allowlist so CSE queries stay within practical length. */
export function chunkSites(sites: string[], size = 8): string[][] {
  const chunks: string[][] = [];
  for (let i = 0; i < sites.length; i += size) {
    chunks.push(sites.slice(i, i + size));
  }
  return chunks;
}
