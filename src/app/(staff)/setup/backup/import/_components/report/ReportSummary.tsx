import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";
import { formatReportDate } from "../../_lib/format-report-date";

// The facts at the top of a report. Counts and names only.
export function ReportSummary({ report }: { report: OakcloudImportReport }) {
  const check = report.schemaCheck;
  return (
    <div className="stack">
      <span className="s">Backup {report.backupName} · made {formatReportDate(report.createdAt)}</span>
      <span className="s">
        {check.ok ? "Schema check passed." : "Schema check did not pass."}
        {check.unknownMigrations.length > 0 ? " Unknown Oakcloud migrations: " + check.unknownMigrations.length + "." : ""}
        {check.missingMigrations.length > 0 ? " Missing Oakcloud migrations: " + check.missingMigrations.length + "." : ""}
      </span>
      <span className="s">
        {report.workspaces.length} workspace(s) · {report.lockedSecrets} locked secret(s) kept out · {report.skippedFiles} file(s) skipped
      </span>
    </div>
  );
}
