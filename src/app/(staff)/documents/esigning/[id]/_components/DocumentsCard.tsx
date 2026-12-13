import { Card, EmptyState } from "@/components/ui";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { completedFiles } from "@/server/esigning/completed-files";
import { completionState } from "@/server/esigning/completion-state";
import type { EnvelopeView } from "../_lib/envelope-types";
import { documentRows } from "../_lib/document-rows";
import { CompletionPoll } from "./CompletionPoll";
import { DocumentFileRow } from "./DocumentFileRow";
import { DownloadAll } from "./DownloadAll";
import { RetryCompletionButton } from "./RetryCompletionButton";

// The documents of an envelope, one row each. On a completed envelope the rows are the finished files (the combined or signed copy
// of each document, the certificate, imported packages) with "Download all" for one zip; until then, and when the files could not
// be made, the rows are the originals.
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
    <Card
      id="documents"
      title="Documents"
      subtitle={subtitle}
      actions={
        hasFinished ? (
          <DownloadAll
            href={"/documents/esigning/" + envelope.id + "/download-all" + (back ? "?back=" + encodeURIComponent(back) : "")}
            failure={downloadFailure}
          />
        ) : undefined
      }
    >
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
      {rows.length === 0 ? (
        <EmptyState title="No documents" />
      ) : (
        <div className="list">
          {rows.map((row) => (
            <DocumentFileRow
              key={row.key}
              name={row.name}
              detail={row.detail}
              previewHref={row.previewHref}
              downloadHref={row.downloadHref}
              originalHref={row.originalHref}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
