import { describeSkipReasons } from "./describe-skip-reasons";
import type { OakcloudImportReport } from "../report/oakcloud-import-report";

// Prints the report to the terminal: counts, ids and reasons only.
export function printImportSummary(report: OakcloudImportReport): void {
  console.log((report.dryRun ? "Dry run of " : "Import of ") + report.backupName + " (" + report.backupId + ", made " + report.createdAt + ")");
  for (const ws of report.workspaces) {
    console.log("Workspace " + (ws.slug || ws.id) + " (" + ws.id + ")");
    for (const m of ws.modules) console.log("  " + m.module + ": read " + m.read + ", written " + m.written + ", skipped " + m.skipped + ", warnings " + m.warnings.length);
    for (const m of ws.modules) for (const line of describeSkipReasons(m)) console.log("    skipped, " + m.module + " / " + line);
    if (ws.verify) console.log("  verify: " + (ws.verify.passed ? "passed" : "FAILED") + " - " + ws.verify.summary);
  }
  for (const warning of report.warnings) console.log("Warning: " + warning);
  for (const blocker of report.blockers) console.log("Blocker: " + blocker);
}
