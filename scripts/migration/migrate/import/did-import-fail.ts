import type { OakcloudImportReport } from "../report/oakcloud-import-report";

// True when the report has a blocker or a workspace whose verification failed.
export function didImportFail(report: OakcloudImportReport): boolean {
  return report.blockers.length > 0 || report.workspaces.some((ws) => ws.verify !== undefined && !ws.verify.passed);
}
