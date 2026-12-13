import type { listEnvelopes } from "@/server/esigning/list-envelopes";
import type { ListedDocument } from "@/server/esigning/load-envelope-document-list";
import type { EnvelopeRowActionKind } from "../_lib/envelope-row-action";
import type { SigningSummary } from "../_lib/signing-summary";

type ListedEnvelope = Awaited<ReturnType<typeof listEnvelopes>>["rows"][number];

// A listed envelope with its dates already written as text on the server, so the browser never works out "today" itself
// (near midnight in Singapore the two could differ and the page would not match what the server sent).
export type EnvelopeListRow = ListedEnvelope & {
  /** The reference, document count and signers, so cards with the same title can be told apart. */
  identity: string;
  signatures: SigningSummary;
  /** The day of the latest event, and the whole event for the hover text. */
  lastActivity: { date: string; title: string } | null;
  nextReminder: string | null;
  expiresAt: { text: string; soon: boolean } | null;
  /** "Sent 3 Dec 26", "Completed 5 Dec 26" and so on. */
  stageAt: string | null;
  documents: ListedDocument[];
  /** A draft this person can edit, so the row opens the wizard. */
  opensWizard: boolean;
  action: EnvelopeRowActionKind;
  /** The column without a header that carries the row link when Envelope is hidden. */
  open: null;
};

// The signing progress of an envelope, for example "2 of 3 signed". With no signers yet it says so.
export function signedText(row: Pick<EnvelopeListRow, "signedCount" | "signerCount">): string {
  if (row.signerCount === 0) return "No signers yet";
  return row.signedCount + " of " + row.signerCount + " signed";
}
