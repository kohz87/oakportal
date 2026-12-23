import type { MissingField } from "./missing-field";
import type { RunRow } from "./wizard-types";

export interface MissingGroup {
  companyId: string;
  companyName: string;
  missing: MissingField[];
}

// The missing fields of each company across all its drafts, each key once, in the order first seen.
export function groupMissingByCompany(rows: readonly Pick<RunRow, "companyId" | "companyName" | "missing">[]): MissingGroup[] {
  const groups = new Map<string, MissingGroup>();
  for (const row of rows) {
    if (row.missing.length === 0) continue;
    const group = groups.get(row.companyId) ?? { companyId: row.companyId, companyName: row.companyName, missing: [] };
    for (const field of row.missing) if (!group.missing.some(({ key }) => key === field.key)) group.missing.push(field);
    groups.set(row.companyId, group);
  }
  return [...groups.values()];
}
