import { Card } from "@/components/ui";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import type { CompletionState } from "@/server/esigning/completion-state";
import { completionMailPending } from "../_lib/completion-mail-pending";
import type { EnvelopeView } from "../_lib/envelope-types";
import type { IssuedFile } from "../_lib/issued-files";
import { CompletionPoll } from "./CompletionPoll";
import { RetryCompletionButton } from "./RetryCompletionButton";

const TITLES = {
  preparing: "All signatures received, preparing files",
  ready: "Files ready",
  failed: "Files could not be made",
} as const;

const SIGNED_KINDS = ["SIGNED_DOCUMENT", "DOCUMENT_WITH_CERTIFICATE"];
const PACKAGE_KINDS = ["PACKAGE_DOCUMENTS", "PACKAGE_DOCUMENTS_WITH_CERTIFICATE"];

// The signed files of a completed envelope and what became of them: being made, ready (with every file named when there
// is more than one signed PDF or an old package), or failed with the reason and the next try or the Try again button.
// The completion mail lines sit under it. The header carries a download button only where there is one such file.
export function CompletionFilesCard({
  envelope,
  state,
  files,
  mailLines,
  canRetry,
}: {
  envelope: EnvelopeView;
  state: CompletionState | null;
  files: IssuedFile[];
  mailLines: string[];
  canRetry: boolean;
}) {
  const orderOf = (file: IssuedFile) => envelope.documents.findIndex((document) => document.id === file.documentId);
  const signed = files.filter((file) => SIGNED_KINDS.includes(file.kind)).sort((a, b) => orderOf(a) - orderOf(b));
  const others = files.filter((file) => !SIGNED_KINDS.includes(file.kind));
  // Listed whenever the header cannot carry them all: several documents or files, or an old package.
  const listAll =
    signed.length > 1 ||
    (signed.length === 1 && envelope.documents.length !== 1) ||
    files.filter((file) => file.kind === "CERTIFICATE").length > 1 ||
    files.some((file) => PACKAGE_KINDS.includes(file.kind));
  return (
    <Card title={state ? TITLES[state.kind] : "Completion emails"}>
      {state?.kind === "preparing" ? <CompletionPoll waitingFor="files" /> : null}
      {/* A slot of its own, so it starts its own short schedule when the files become ready. */}
      {state?.kind === "ready" && completionMailPending(envelope, new Date()) ? <CompletionPoll waitingFor="mail" /> : null}
      {state?.kind === "failed" ? (
        <>
          <p>{state.reason}</p>
          <p className="foot-note">
            {state.nextTryAt ? "It is tried again automatically at about " + formatDateTimeSgt(state.nextTryAt) + "." : "The automatic tries are used up."}
          </p>
          {canRetry ? <RetryCompletionButton envelopeId={envelope.id} /> : null}
        </>
      ) : null}
      {state?.kind === "ready" ? (
        <>
          {listAll ? (
            <div className="stack">
              {[...signed, ...others].map((file) => (
                <a key={file.id} className="esg-block" href={file.href} title={file.title} aria-label={file.fullName}>
                  {file.label}
                </a>
              ))}
            </div>
          ) : null}
          <p className="foot-note">New envelopes have one signed PDF per document and one certificate of completion.</p>
        </>
      ) : null}
      {mailLines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </Card>
  );
}
