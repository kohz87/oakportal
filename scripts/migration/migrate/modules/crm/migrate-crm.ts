import type { MigrationContext, ModuleResult } from "../../context/types";
import { runSpecs } from "../../engine/run-specs";
import { CRM_SPECS } from "./crm-specs";

// CRM: companies, contacts, officers, shareholders, charges and their links.
export function migrateCrm(ctx: MigrationContext): Promise<ModuleResult> {
  return runSpecs(ctx, "crm", CRM_SPECS);
}
