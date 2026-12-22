import { classifyCompanyNameMatch } from "./classify-company-name-match";
import { isRegisterRowKept } from "./is-register-row-kept";
import type { RegisterCandidate } from "./find-register-candidates";
import { NAME_CHECK_RECORD_LIMIT, type NameCheckRecordValue } from "@/lib/forms/name-check/name-check-types";

// The register rows that match the name, one per company, identical matches first, at most NAME_CHECK_RECORD_LIMIT. A row that
// the register rule does not keep is skipped before it is compared. Two rows with the same UEN (or the same name, with no UEN)
// count once.
export function collectNameMatches(name: string, rows: readonly RegisterCandidate[]): NameCheckRecordValue[] {
  const seen = new Set<string>();
  const identical: NameCheckRecordValue[] = [];
  const similar: NameCheckRecordValue[] = [];
  for (const row of rows) {
    if (!isRegisterRowKept(row)) continue;
    const matchType = classifyCompanyNameMatch(name, row.entityName);
    if (!matchType) continue;
    const key = row.uen || row.entityName.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const record: NameCheckRecordValue = { uen: row.uen, entityName: row.entityName, entityStatus: row.entityStatus, matchType };
    if (matchType === "IDENTICAL") identical.push(record);
    else similar.push(record);
  }
  return [...identical, ...similar].slice(0, NAME_CHECK_RECORD_LIMIT);
}
