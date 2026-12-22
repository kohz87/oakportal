import { isNameCheckRecord } from "./is-name-check-record";
import { parseNameCheckResultMap } from "./parse-name-check-result-map";
import { NAME_CHECK_METADATA_KEY } from "./name-check-metadata-key";
import type { NameCheckResultValue } from "./name-check-types";

// The name checks stored with a submission (its metadata's nameCheckResults), keyed by question. Anything unreadable is left out.
export function readNameCheckResults(metadata: unknown): Record<string, NameCheckResultValue> {
  return isNameCheckRecord(metadata) ? parseNameCheckResultMap(metadata[NAME_CHECK_METADATA_KEY]) : {};
}
