import type { MigrationContext, ModuleResult } from "../../context/types";
import { runSpecs } from "../../engine/run-specs";
import { AUDIT_SPECS } from "./audit-specs";

// Audit trail and communication log.
export function migrateAudit(ctx: MigrationContext): Promise<ModuleResult> {
  return runSpecs(ctx, "audit", AUDIT_SPECS);
}
