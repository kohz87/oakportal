// Which documents one recipient of the completion mail may be given. A document set to everyone goes to every
// recipient; one set to signers only goes to a signer who signs it. Someone who is not on the envelope (an extra
// copy address) is passed as recipient null and gets the everyone documents only.
export function documentIdsForCopy(
  recipient: { id: string; type: string } | null,
  documents: readonly { id: string; visibility: string }[],
  assignments: readonly { recipientId: string; documentId: string }[],
): string[] {
  return documents
    .filter((doc) => {
      if (doc.visibility !== "SIGNERS_ONLY") return true;
      return recipient !== null && recipient.type === "SIGNER" && assignments.some((a) => a.recipientId === recipient.id && a.documentId === doc.id);
    })
    .map((doc) => doc.id);
}
