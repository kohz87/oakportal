import type { GapPlan } from "./gap-plan-types";
import { MIGRATION_CHANGES } from "./migration-changes";
import type { MigrationChange } from "./migration-change";
import { traceSourceName } from "./trace-source-name";

// The plan for a backup that lacks some Oakcloud migrations: what they would have created, added or renamed.
export function createGapPlan(missing: readonly string[], changes: Record<string, MigrationChange> = MIGRATION_CHANGES): GapPlan {
  return { missing, trace: (table, column) => traceSourceName(missing, changes, table, column) };
}
