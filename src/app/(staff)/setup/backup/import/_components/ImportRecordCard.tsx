import { Card, EmptyState } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import type { OakcloudImportView } from "@/server/migration-import/record/to-import-view";
import { importErrorText } from "../_lib/error-text";
import { ImportProgressPanel } from "./ImportProgressPanel";
import { ImportStatusPill } from "./ImportStatusPill";
import { ImportNowForm } from "./ImportNowForm";
import { PreviewForm } from "./PreviewForm";
import { RefreshWhileRunning } from "./RefreshWhileRunning";
import { RemoveFileButton } from "./RemoveFileButton";
import { DeleteEntryButton } from "./DeleteEntryButton";

// The latest import: its file, what is running, the forms that move it on, and the notice for a failure.
export function ImportRecordCard({ view }: { view: OakcloudImportView }) {
  const running = view.status === "PREVIEWING" || view.status === "IMPORTING";
  const errorText = importErrorText(view.errorCode);
  return (
    <Card
      title={view.fileName}
      subtitle={view.sizeText + " · uploaded " + formatDateTime(new Date(view.createdAt)) + " · sha256 " + view.sha256Short + "…"}
      actions={<ImportStatusPill status={view.status} />}
    >
      <div className="stack form-gap">
        <RefreshWhileRunning active={running} />
        {running ? <ImportProgressPanel progress={view.progress} /> : null}
        {errorText ? <p role="alert" className="notice">{errorText}</p> : null}
        {!view.hasFile ? <EmptyState title="The file has been removed" description="The report is kept. Upload or pick the backup again to run it." /> : null}
        {view.hasFile && !running && view.previewBlockedReason === null ? <PreviewForm importId={view.id} /> : null}
        {view.hasFile && !running && view.previewBlockedReason !== null ? <p className="s">{view.previewBlockedReason}</p> : null}
        {view.hasFile && view.dryRunReport !== null ? (
          <ImportNowForm importId={view.id} blockedReason={running ? "An import or preview is running." : view.importBlockedReason} />
        ) : null}
        {!running ? (
          <div className="acts">
            {view.hasFile ? <RemoveFileButton importId={view.id} /> : null}
            <DeleteEntryButton importId={view.id} fileName={view.fileName} />
          </div>
        ) : null}
      </div>
    </Card>
  );
}
