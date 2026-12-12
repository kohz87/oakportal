import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";

// Why a draft cannot be sent yet, in plain words, or null when it has a document, a signer and no lapsed date. The server checks
// the same and more when it sends; this only explains the button.
export function draftSendBlock(
  envelope: { documents: unknown[]; recipients: { type: string }[]; expiryDays?: number | null; expiresAt?: Date | null },
  now: Date = new Date(),
): string | null {
  const noDocuments = envelope.documents.length === 0;
  const noSigners = !envelope.recipients.some((recipient) => recipient.type === "SIGNER");
  if (noDocuments && noSigners) return "Add a document and a signer first.";
  if (noDocuments) return "Add a document first.";
  if (noSigners) return "Add a signer first.";
  if (!envelope.expiryDays && envelope.expiresAt && envelope.expiresAt.getTime() <= now.getTime()) {
    return "The expiry date, " + formatDateTimeSgt(envelope.expiresAt) + ", has passed. Choose a new expiry first.";
  }
  return null;
}
