import type { MigrationContext, ModuleResult } from "../../context/types";
import { runSpecs } from "../../engine/run-specs";
import { ESIGNING_SPECS } from "./esigning-specs";

// E-signing: envelopes, documents, recipients, events, issued certificates and field values.
export function migrateEsigning(ctx: MigrationContext): Promise<ModuleResult> {
  return runSpecs(ctx, "esigning", ESIGNING_SPECS);
}
