// Why a draft cannot be sent yet, in plain words, or null when it has a document and a signer. The server checks
// the same and more when it sends; this only explains the button.
export function draftSendBlock(envelope: { documents: unknown[]; recipients: { type: string }[] }): string | null {
  const noDocuments = envelope.documents.length === 0;
  const noSigners = !envelope.recipients.some((recipient) => recipient.type === "SIGNER");
  if (noDocuments && noSigners) return "Add a document and a signer first.";
  if (noDocuments) return "Add a document first.";
  if (noSigners) return "Add a signer first.";
  return null;
}
