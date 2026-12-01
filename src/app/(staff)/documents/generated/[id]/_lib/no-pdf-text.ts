// What the empty preview says. A draft can be made again; a finalized or signed document is never sent back to be regenerated.
export function noPdfText(isDraft: boolean): string {
  return isDraft
    ? "This draft has not been turned into a PDF yet. Generate it again from Generate documents."
    : "The PDF for this document could not be found. Ask an administrator to check the stored files.";
}
