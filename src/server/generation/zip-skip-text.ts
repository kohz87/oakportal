// Why a document is left out of the zip of PDFs: the server sends the code, the list and "Not included.txt" show the words.
export const ZIP_SKIP_TEXT = {
  "not-found": "Document not found.",
  "no-pdf": "It has no PDF yet.",
  "missing-file": "The stored file is missing.",
  "print-limit": "No saved PDF yet. Open it, or download fewer at once.",
  "changed-draft": "It shows something else than when it was last saved, so its PDF has to be made again. Open it and save it, or download fewer at once.",
  refused: "It could not be included.",
} as const;

export type ZipSkipCode = keyof typeof ZIP_SKIP_TEXT;
