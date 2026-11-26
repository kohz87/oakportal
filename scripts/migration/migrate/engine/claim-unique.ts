import type { MigrationContext } from "../context/types";
import { uniqueKey } from "./unique-key";
import type { TableSpec } from "./types";

// Records the unique values of a row that was written, so later duplicates can find it.
export function claimUnique(ctx: MigrationContext, spec: TableSpec, data: Record<string, unknown>, targetId: string): void {
  for (const fields of spec.unique ?? []) {
    const key = uniqueKey(spec, fields, data);
    if (key !== null && !ctx.seenUnique.has(key)) ctx.seenUnique.set(key, targetId);
  }
}
