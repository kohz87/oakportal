import type { MigrationContext } from "../context/types";
import { uniqueKey } from "./unique-key";
import type { TableSpec } from "./types";

export interface Duplicate {
  reason: string;
  // Target id of the row that already holds these unique values.
  targetId: string;
}

// A row whose unique values were already claimed by an earlier row of this run is a duplicate; returns that row's target id.
export function findDuplicate(ctx: MigrationContext, spec: TableSpec, data: Record<string, unknown>): Duplicate | null {
  for (const fields of spec.unique ?? []) {
    const key = uniqueKey(spec, fields, data);
    if (key === null) continue;
    const first = ctx.seenUnique.get(key);
    if (first !== undefined) {
      return { reason: `same ${fields.join(" + ")} as an earlier row, merged into it`, targetId: first };
    }
  }
  return null;
}
