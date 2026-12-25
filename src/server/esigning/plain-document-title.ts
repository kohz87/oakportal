// Ends the name of a document that went along and nobody signed.
export const READING_MARK = " (sent for reading)";

// The title of a document from its file name: without ".pdf", and without the mark of an earlier time it went along for reading. Every copy gets the ending
// of this envelope, so an old mark must never speak for it.
export function plainDocumentTitle(fileName: string): string {
  let title = fileName.replace(/\.pdf$/i, "");
  while (title.endsWith(READING_MARK)) title = title.slice(0, -READING_MARK.length);
  return title;
}
