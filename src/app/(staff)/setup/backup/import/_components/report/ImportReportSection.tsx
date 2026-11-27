import { Card } from "@/components/ui";
import type { OakcloudImportReport } from "@/server/migration-import/report/import-report-type";
import type { OakcloudImportView } from "@/server/migration-import/record/to-import-view";
import { PreviewReport } from "./PreviewReport";

// The report that belongs to the row's state: a finished import shows its final report, a preview shows the dry run.
export function ImportReportSection({ view }: { view: OakcloudImportView }) {
  if (view.status === "DONE" && view.finalReport) {
    return <PreviewReport report={view.finalReport as OakcloudImportReport} title="Import report" />;
  }
  if ((view.status === "PREVIEWED" || view.status === "FAILED") && view.dryRunReport) {
    return <PreviewReport report={view.dryRunReport as OakcloudImportReport} title="Preview report" />;
  }
  return <Card title="Report" subtitle="A report appears here once a preview has finished." />;
}
