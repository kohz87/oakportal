import { PDF_UNAVAILABLE_NOTE } from "@/lib/templates/word-template-notes";

// What the empty preview says. A draft can be made again; a finalized or signed document is never sent back to be regenerated.
// A document made from a Word template says why it has no PDF, and that its Word file can still be downloaded.
export function noPdfText(isDraft: boolean, wordFile = false): string {
  if (wordFile) return PDF_UNAVAILABLE_NOTE + ". Download the Word file to read or edit the document.";
  return isDraft
    ? "This draft has not been turned into a PDF yet. Generate it again from Generate documents."
    : "The PDF for this document could not be found. Ask an administrator to check the stored files.";
}
