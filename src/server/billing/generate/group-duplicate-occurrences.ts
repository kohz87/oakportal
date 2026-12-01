import type { DuplicateCandidate, DuplicateGroup } from "./duplicate-occurrence-types";

// Groups live rows by fee line and period and returns the groups of two or more. Pure; the order follows the first row of each.
export function groupDuplicateOccurrences(rows: DuplicateCandidate[]): DuplicateGroup[] {
  const groups = new Map<string, DuplicateGroup>();
  for (const row of rows) {
    const key = row.feeLineId + "|" + row.billingPeriodKey;
    const group = groups.get(key) ?? { workspaceId: row.workspaceId, feeLineId: row.feeLineId, billingPeriodKey: row.billingPeriodKey, rows: [] };
    group.rows.push(row);
    groups.set(key, group);
  }
  return [...groups.values()].filter((group) => group.rows.length > 1);
}
