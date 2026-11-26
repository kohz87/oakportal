import type { MigrationContext, ModuleResult } from "../../context/types";
import { runSpecs } from "../../engine/run-specs";
import { WORK_SPECS } from "./work-specs";
import { TASK_SPECS } from "./work-task-specs";
import { linkCurrentVersions } from "./link-current-versions";

// Work: service catalogue, calendar, deadline rules, client services, deadlines and task pipelines.
export async function migrateWork(ctx: MigrationContext): Promise<ModuleResult> {
  const result = await runSpecs(ctx, "work", [...WORK_SPECS, ...TASK_SPECS]);
  const linked = await linkCurrentVersions(ctx);
  result.tables.DeadlineRule = { ...(result.tables.DeadlineRule ?? { read: 0, written: 0, skipped: 0, reasons: {} }), linkedCurrentVersion: linked } as typeof result.tables.DeadlineRule;
  return result;
}
