import type { MigrationContext, ModuleResult } from "../../context/types";
import { runSpecs } from "../../engine/run-specs";
import { FORMS_SPECS } from "./forms-specs";

// Forms: definitions, options, responses and uploaded answers.
export function migrateForms(ctx: MigrationContext): Promise<ModuleResult> {
  return runSpecs(ctx, "forms", FORMS_SPECS);
}
