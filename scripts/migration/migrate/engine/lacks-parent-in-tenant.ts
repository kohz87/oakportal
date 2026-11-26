import type { TableSpec } from "./types";

// S5: "all"-scope tables are read without a tenant filter and kept only through a parent that resolved in this
// workspace. A row whose parent keys are all empty (or out of scope) would pass with no tenant link at all, so it is
// left out. A table with no parent fields at all (for example the ACRA registry) has nothing to check.
export function lacksParentInTenant(spec: TableSpec, data: Record<string, unknown>, parentFields: string[]): boolean {
  if (spec.scope !== "all" || parentFields.length === 0) return false;
  return parentFields.every((field) => data[field] === null || data[field] === undefined);
}
