import { Card } from "@/components/ui";
import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";
import { ReportMessages } from "./ReportMessages";
import { ReportSummary } from "./ReportSummary";
import { ReportWorkspaces } from "./ReportWorkspaces";

// The full report of a preview or an import: summary, blockers and warnings, then each workspace with its module counts.
export function PreviewReport({ report, title }: { report: OakcloudImportReport; title: string }) {
  return (
    <Card title={title} subtitle={report.dryRun ? "Nothing was written" : "Written to this install"}>
      <div className="stack">
        <ReportSummary report={report} />
        <ReportMessages blockers={report.blockers} warnings={report.warnings} />
        <ReportWorkspaces workspaces={report.workspaces} dryRun={report.dryRun} />
      </div>
    </Card>
  );
}
