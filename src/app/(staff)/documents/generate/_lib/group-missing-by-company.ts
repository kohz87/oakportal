import type { RunRow } from "./wizard-types";

export interface MissingGroup {
  companyId: string;
  companyName: string;
  keys: string[];
}

// The missing placeholder keys of each company across all its drafts, each key once, in the order first seen.
export function groupMissingByCompany(rows: readonly Pick<RunRow, "companyId" | "companyName" | "missing">[]): MissingGroup[] {
  const groups = new Map<string, MissingGroup>();
  for (const row of rows) {
    if (row.missing.length === 0) continue;
    const group = groups.get(row.companyId) ?? { companyId: row.companyId, companyName: row.companyName, keys: [] };
    for (const key of row.missing) if (!group.keys.includes(key)) group.keys.push(key);
    groups.set(row.companyId, group);
  }
  return [...groups.values()];
}
