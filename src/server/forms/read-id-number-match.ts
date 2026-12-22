import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import type { IdNumberMatch } from "./find-id-number-match";

// The ID number match a response stored when it was submitted, or null (older responses, and responses without that question).
export function readIdNumberMatch(metadata: unknown): IdNumberMatch | null {
  const stored = asJsonRecord(asJsonRecord(metadata).idNumberMatch);
  return typeof stored.fieldKey === "string" && typeof stored.hash === "string" ? { fieldKey: stored.fieldKey, hash: stored.hash } : null;
}
