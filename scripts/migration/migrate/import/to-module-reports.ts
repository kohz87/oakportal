import type { ModuleResult } from "../context/types";
import type { OakcloudImportModuleReport } from "../report/oakcloud-import-report";
import { summarizeModuleWarnings } from "./summarize-module-warnings";

export function toModuleReports(results: ModuleResult[]): OakcloudImportModuleReport[] {
  return results.map((r) => ({ module: r.module, read: r.read, written: r.written, skipped: r.skipped, warnings: summarizeModuleWarnings(r) }));
}
