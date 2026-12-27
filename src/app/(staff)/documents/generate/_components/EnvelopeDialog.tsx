import Link from "next/link";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { WorkflowDocument } from "@/server/generation/workflow/load-draft-workflow";
import { envelopeHref } from "../_lib/envelope-href";

export interface EnvelopeDialogProps {
  open: boolean;
  /** The company's documents, in their order. */
  documents: WorkflowDocument[];
  /** The one it was pressed on: it always goes along. */
  documentId: string;
  leftOut: readonly string[];
  busy: boolean;
  onLeftOut: (ids: string[]) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

// Before an envelope is made from a document: which of the company's documents go in it, because they are all finalised. One that is in an envelope stays there. When this one's was begun and isn't finished,
// it is gone on with, for the documents it was begun for; the way to it is there for whoever wants others.
export function EnvelopeDialog({ open, documents, documentId, leftOut, busy, onLeftOut, onConfirm, onCancel }: EnvelopeDialogProps) {
  const isAlone = documents.length === 1;
  const goesOn = documents.find(({ id }) => id === documentId)?.isHalf === true;
  const note = ({ status, toDo, envelopeId, isHalf }: WorkflowDocument) => (isHalf ? "In an envelope that isn’t finished" : envelopeId ? "In an envelope already" : status === "FINALIZED" ? "Finalised already" : toDo ? toDo + " to fill in" : null);
  const way = ({ title, envelopeId, isHalf }: WorkflowDocument) =>
    isHalf && envelopeId ? (
      <Link className="envelope-way" href={envelopeHref(envelopeId)} aria-label={"Open the envelope of " + title}>
        Open it
      </Link>
    ) : null;
  return (
    <ConfirmDialog open={open} title="Create envelope in e-signing" confirmLabel={busy ? "Creating…" : goesOn ? "Finish the envelope" : "Finalise and create the envelope"} pending={busy} onConfirm={onConfirm} onCancel={onCancel}>
      {goesOn ? (
        <p>
          An envelope for {isAlone ? "this document" : "the ticked documents"} was begun and isn’t finished. This finishes it; nothing is sent yet. {isAlone ? "To start afresh" : "To choose other documents"}, open it and discard it first.
        </p>
      ) : (
        <p>{isAlone ? "The document is finalised and put in an envelope; nothing is sent yet." : "The ticked documents are finalised and put in one envelope; nothing is sent yet."}</p>
      )}
      {isAlone ? (
        way(documents[0]!)
      ) : (
        <ul className="envelope-ticks" aria-label="Documents for the envelope">
          {documents.map((one) => {
            const isOut = leftOut.includes(one.id);
            return (
              <li key={one.id}>
                <label className="row-center check-row">
                  <input type="checkbox" checked={!isOut} disabled={busy || goesOn || one.id === documentId || one.envelopeId !== null} onChange={() => onLeftOut(isOut ? leftOut.filter((id) => id !== one.id) : [...leftOut, one.id])} />
                  <span>
                    {one.title}
                    {note(one) ? <span className="sub">{note(one)}</span> : null}
                  </span>
                </label>
                {way(one)}
              </li>
            );
          })}
        </ul>
      )}
    </ConfirmDialog>
  );
}
