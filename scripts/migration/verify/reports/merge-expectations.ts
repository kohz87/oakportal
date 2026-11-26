import type { ReportEntry, ReportExpectation } from "../types";

// Each table takes its numbers from the newest migrator report (entries are newest first) that has it.
// Dry runs, and reports of another workspace or source tenant, are never used.
export function mergeExpectations(entries: ReportEntry[], slug: string, tenantId: string): Map<string, ReportExpectation> {
  const out = new Map<string, ReportExpectation>();
  for (const { file, report } of entries) {
    if (report.dryRun || report.workspace.slug !== slug || report.sourceTenantId !== tenantId) continue;
    for (const mod of report.modules) {
      for (const [table, counts] of Object.entries(mod.tables)) {
        if (out.has(table)) continue;
        const rowWarnings = report.warnings
          .filter((w) => w.table === table && w.sourceId !== null)
          .map((w) => ({ sourceId: w.sourceId, message: w.message }));
        out.set(table, { read: counts.read, written: counts.written, skipped: counts.skipped, reasons: counts.reasons, reportFile: file, rowWarnings });
      }
    }
  }
  return out;
}
