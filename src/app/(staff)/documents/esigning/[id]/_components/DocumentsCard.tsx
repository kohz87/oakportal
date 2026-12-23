import { EmptyState } from "@/components/ui";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { completedFiles } from "@/server/esigning/completed-files";
import { completionState } from "@/server/esigning/completion-state";
import type { EnvelopeView } from "../_lib/envelope-types";
import { documentRows } from "../_lib/document-rows";
import { envelopeTabs } from "../_lib/envelope-tabs";
import { CompletionPoll } from "./CompletionPoll";
import { DownloadAll } from "./DownloadAll";
import { EnvelopeDocuments } from "./EnvelopeDocuments";
import { RetryCompletionButton } from "./RetryCompletionButton";

// The documents of an envelope, a tab each. On a completed envelope they are the finished files (the combined or signed copy
// of each document, imported packages, and the certificate last) with "Download all" for one zip; until then, and when the files could not
// be made, they are the originals.
export function DocumentsCard({
  envelope,
  canRetry,
  back,
  downloadFailure = null,
}: {
  envelope: EnvelopeView;
  canRetry: boolean;
  /** The page's own ?back=, so a failed "Download all" returns with it. */
  back?: string;
  downloadFailure?: string | null;
}) {
  const now = new Date();
  const state = completionState(envelope, now);
  const files = envelope.status === "COMPLETED" ? completedFiles(envelope) : null;
  const rows = documentRows(envelope, files);
  const subtitle =
    state?.kind === "ready"
      ? "Files ready"
      : state?.kind === "preparing"
        ? "All signatures received, the files are being made"
        : state?.kind === "failed"
          ? "The files could not be made"
          : undefined;
  const hasFinished = files !== null && (files.documents.length > 0 || files.others.length > 0);
  return (
    <section id="documents" className="stack esg-documents" aria-labelledby="documents-title">
      <div className="card-h">
        <div>
          <h2 id="documents-title">Documents</h2>
          {subtitle ? <p className="s">{subtitle}</p> : null}
        </div>
        {hasFinished ? (
          <DownloadAll
            href={"/documents/esigning/" + envelope.id + "/download-all" + (back ? "?back=" + encodeURIComponent(back) : "")}
            failure={downloadFailure}
          />
        ) : null}
      </div>
      {state?.kind === "preparing" ? <CompletionPoll waitingFor="files" /> : null}
      {state?.kind === "failed" ? (
        <div className="stack">
          <p>{state.reason}</p>
          <p className="foot-note">
            {state.nextTryAt ? "It is tried again automatically at about " + formatDateTimeSgt(state.nextTryAt) + "." : "The automatic tries are used up."}
          </p>
          {canRetry ? <RetryCompletionButton envelopeId={envelope.id} /> : null}
        </div>
      ) : null}
      {rows.length === 0 ? <EmptyState title="No documents" /> : <EnvelopeDocuments rows={rows} tabs={envelopeTabs(envelope, rows)} />}
    </section>
  );
}
