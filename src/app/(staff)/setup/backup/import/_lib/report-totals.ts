import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";

export type ReportTotals = { read: number; written: number; skipped: number; warnings: number };

// Sums the module counts of every workspace in a report.
export function reportTotals(report: OakcloudImportReport): ReportTotals {
  const totals: ReportTotals = { read: 0, written: 0, skipped: 0, warnings: 0 };
  for (const workspace of report.workspaces) {
    for (const moduleCounts of workspace.modules) {
      totals.read += moduleCounts.read;
      totals.written += moduleCounts.written;
      totals.skipped += moduleCounts.skipped;
      totals.warnings += moduleCounts.warnings.length;
    }
  }
  return totals;
}
