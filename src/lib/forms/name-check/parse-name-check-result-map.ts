import { isNameCheckRecord } from "./is-name-check-record";
import { parseNameCheckResult } from "./parse-name-check-result";
import type { NameCheckResultValue } from "./name-check-types";

// The stored results of one submission, keyed by question. Entries that do not read as a result are left out.
export function parseNameCheckResultMap(value: unknown): Record<string, NameCheckResultValue> {
  if (!isNameCheckRecord(value)) return {};
  const results: Record<string, NameCheckResultValue> = {};
  for (const [key, entry] of Object.entries(value)) {
    const parsed = parseNameCheckResult(entry);
    if (parsed) results[key] = parsed;
  }
  return results;
}
