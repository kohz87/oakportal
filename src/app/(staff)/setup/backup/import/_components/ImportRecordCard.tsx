import { Card, EmptyState } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import type { OakcloudImportView } from "@/server/migration-import/record/to-import-view";
import { noWorkspaceDataNote } from "@/server/migration-import/template-files/no-workspace-data-note";
import { importErrorText } from "../_lib/error-text";
import { existingWorkspaceNames } from "../_lib/existing-workspace-names";
import { overwriteNotice } from "../_lib/overwrite-notice";
import { ImportProgressPanel } from "./ImportProgressPanel";
import { ImportStatusPill } from "./ImportStatusPill";
import { ImportNowForm } from "./ImportNowForm";
import { PreviewForm } from "./PreviewForm";
import { RestoreTemplateFilesForm } from "./RestoreTemplateFilesForm";
import { RefreshWhileRunning } from "@/app/(staff)/_shared/RefreshWhileRunning";
import { RemoveFileButton } from "./RemoveFileButton";
import { DeleteEntryButton } from "./DeleteEntryButton";

const NO_DATA_NOTE = noWorkspaceDataNote([]);

// The latest import: its file, what is running, the forms that move it on, and the notice for a failure.
export function ImportRecordCard({ view, switchTo = [] }: { view: OakcloudImportView; switchTo?: string[] }) {
  const importRunning = view.status === "PREVIEWING" || view.status === "IMPORTING";
  const running = importRunning || view.restoring;
  const errorText = importErrorText(view.errorCode);
  return (
    <Card
      title={view.fileName}
      subtitle={view.sizeText + " · uploaded " + formatDateTime(new Date(view.createdAt)) + " · sha256 " + view.sha256Short + "…"}
      actions={<ImportStatusPill status={view.status} hasFile={view.hasFile} />}
    >
      <div className="stack form-gap">
        <RefreshWhileRunning active={running} />
        {importRunning ? <ImportProgressPanel progress={view.progress} /> : null}
        {view.restoring ? <p role="status" className="s">Restoring Word files from the backup…</p> : null}
        {errorText ? <p role="alert" className="notice">{errorText}</p> : null}
        {view.notes.map((note) => <p key={note} className="s">{switchTo.length > 0 && note === NO_DATA_NOTE ? noWorkspaceDataNote(switchTo) : note}</p>)}
        {!view.hasFile ? <EmptyState title="The file has been removed" description={view.dryRunReport || view.finalReport ? "The report is kept. Upload or pick the backup again to run it." : "Upload or pick the backup again to preview it."} /> : null}
        {view.hasFile && !running && view.previewBlockedReason === null ? <PreviewForm importId={view.id} /> : null}
        {view.hasFile && !running && view.previewBlockedReason !== null ? <p className="s">{view.previewBlockedReason}</p> : null}
        {view.hasFile && view.dryRunReport !== null ? (
          <ImportNowForm
            importId={view.id}
            blockedReason={running ? "An import or preview is running." : view.importBlockedReason}
            overwriteText={overwriteNotice(existingWorkspaceNames(view.dryRunReport))}
          />
        ) : null}
        {view.hasFile && !running ? <RestoreTemplateFilesForm importId={view.id} /> : null}
        <div className="acts">
          {view.hasFile && !running ? <RemoveFileButton importId={view.id} /> : null}
          {/* Offered while running too: the service takes the install lock, so a really running import refuses and a crashed one (stale) is cleared. */}
          <DeleteEntryButton importId={view.id} fileName={view.fileName} />
        </div>
      </div>
    </Card>
  );
}
