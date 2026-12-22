import { isNameCheckRecord } from "@/lib/forms/name-check/is-name-check-record";
import { NAME_CHECK_METADATA_KEY } from "@/lib/forms/name-check/name-check-metadata-key";
import type { NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";


// The submission's metadata with this submission's name-check results under nameCheckResults (Oakcloud's key). Every other key
// stays as it is, such as idNumberMatch. With no results, the key is removed if it is there, and nothing else changes.
export function withNameCheckResults(metadata: unknown, results: Readonly<Record<string, NameCheckResultValue>>): Record<string, unknown> {
  const base: Record<string, unknown> = isNameCheckRecord(metadata) ? { ...metadata } : {};
  if (Object.keys(results).length > 0) return { ...base, [NAME_CHECK_METADATA_KEY]: { ...results } };
  delete base[NAME_CHECK_METADATA_KEY];
  return base;
}
