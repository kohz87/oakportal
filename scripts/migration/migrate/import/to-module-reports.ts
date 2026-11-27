import type { ModuleResult } from "../context/types";
import type { OakcloudImportModuleReport } from "../report/oakcloud-import-report";
import { summarizeModuleWarnings } from "./summarize-module-warnings";

export function toModuleReports(results: ModuleResult[]): OakcloudImportModuleReport[] {
  return results.map((r) => ({
    module: r.module,
    read: r.read,
    written: r.written,
    skipped: r.skipped,
    warnings: summarizeModuleWarnings(r),
    tables: Object.fromEntries(
      Object.entries(r.tables).map(([table, c]) => [table, { read: c.read, written: c.written, skipped: c.skipped, reasons: { ...c.reasons }, ...(c.created !== undefined ? { created: c.created } : {}), ...(c.updated !== undefined ? { updated: c.updated } : {}), ...(c.kept !== undefined ? { kept: c.kept } : {}) }]),
    ),
  }));
}
