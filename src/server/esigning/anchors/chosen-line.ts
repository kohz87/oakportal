// What a line of a signature block is kept by in an envelope (chosenSigners): its document there and its own key.
export function chosenLine(documentId: string, anchorKey: string): string {
  return documentId + "|" + anchorKey;
}
