import type { ZipSkipCode } from "./zip-skip-text";

// Proxies refuse a response whose headers are too large, so the list of documents left out of a zip is cut to this many characters.
const MAX_HEADER = 2000;
const MAX_REASON = 160;

// The documents left out of a zip, as a header value: [id, code] each, with the reason itself for a refusal (the other codes have fixed
// words). Only as many as fit; the total is sent beside it.
export function skippedHeader(skipped: readonly { id: string; code: ZipSkipCode; reason: string }[]): string {
  const rows: string[][] = [];
  let value = encodeURIComponent("[]");
  for (const row of skipped) {
    // Cut by whole characters: half of a pair cannot be encoded.
    const letters = Array.from(row.reason);
    const reason = letters.length > MAX_REASON ? letters.slice(0, MAX_REASON).join("") + "..." : row.reason;
    rows.push(row.code === "refused" ? [row.id, row.code, reason] : [row.id, row.code]);
    const next = encodeURIComponent(JSON.stringify(rows));
    if (next.length > MAX_HEADER) break;
    value = next;
  }
  return value;
}
