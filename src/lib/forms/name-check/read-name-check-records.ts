import { isNameCheckRecord } from "./is-name-check-record";
import { readNameCheckText } from "./read-name-check-text";
import { NAME_CHECK_RECORD_LIMIT, type NameCheckMatchType, type NameCheckRecordValue } from "./name-check-types";

const MATCH_TYPES: readonly string[] = ["SIMILAR_WARNING", "IDENTICAL"];

// The records of a result, each with its text cut to the stored limits. At most NAME_CHECK_RECORD_LIMIT are kept. A record with
// neither a UEN nor a name is dropped.
export function readNameCheckRecords(value: unknown): NameCheckRecordValue[] {
  if (!Array.isArray(value)) return [];
  const records: NameCheckRecordValue[] = [];
  for (const entry of value.slice(0, NAME_CHECK_RECORD_LIMIT)) {
    if (!isNameCheckRecord(entry)) continue;
    const uen = readNameCheckText(entry.uen, 32);
    const entityName = readNameCheckText(entry.entityName, 500);
    if (!uen && !entityName) continue;
    const entityStatus = readNameCheckText(entry.entityStatus, 200);
    const matchType = typeof entry.matchType === "string" && MATCH_TYPES.includes(entry.matchType) ? (entry.matchType as NameCheckMatchType) : undefined;
    records.push({ uen, entityName, entityStatus, ...(matchType ? { matchType } : {}) });
  }
  return records;
}
