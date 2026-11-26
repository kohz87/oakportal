import type { ModuleResult, MigrationWarning } from "../context/types";
import { GAPS } from "./gaps";

export interface MigrationReport {
  generatedAt: string;
  dryRun: boolean;
  workspace: { slug: string; id: string; created: boolean };
  sourceTenantId: string;
  modules: ModuleResult[];
  warnings: MigrationWarning[];
  gaps: string[];
}

// The report holds counts, ids and reasons. It never holds a URL, a key or a personal value.
export function buildReport(
  input: Omit<MigrationReport, "generatedAt" | "warnings" | "gaps" | "modules">,
  modules: ModuleResult[],
): MigrationReport {
  return {
    ...input,
    generatedAt: new Date().toISOString(),
    modules,
    warnings: modules.flatMap((m) => m.warnings),
    gaps: GAPS,
  };
}
