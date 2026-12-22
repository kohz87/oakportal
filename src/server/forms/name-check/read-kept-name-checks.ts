import { isNameCheckRecord } from "@/lib/forms/name-check/is-name-check-record";
import { parseNameCheckResult } from "@/lib/forms/name-check/parse-name-check-result";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";
import { NAME_CHECKS_RESULTS_KEY, NAME_CHECKS_SEEN_KEY, type KeptNameChecks } from "./kept-name-checks-keys";

// The name checks kept in a draft's metadata. Anything of the wrong shape is ignored, so a damaged value never blocks a person.
export function readKeptNameChecks(metadata: unknown): KeptNameChecks {
  const meta = isNameCheckRecord(metadata) ? metadata : {};
  const seenRaw = isNameCheckRecord(meta[NAME_CHECKS_SEEN_KEY]) ? meta[NAME_CHECKS_SEEN_KEY] : {};
  const resultsRaw = isNameCheckRecord(meta[NAME_CHECKS_RESULTS_KEY]) ? meta[NAME_CHECKS_RESULTS_KEY] : {};
  const seen: Record<string, string> = {};
  for (const [key, value] of Object.entries(seenRaw)) if (typeof value === "string") seen[key] = value;
  const results: Record<string, NameCheckResultValue> = {};
  for (const [key, value] of Object.entries(resultsRaw)) {
    // The page draws these, so a damaged one is dropped here rather than breaking the person's saved link.
    const result = parseNameCheckResult(value);
    if (result) results[key] = result;
  }
  return { seen, results };
}
