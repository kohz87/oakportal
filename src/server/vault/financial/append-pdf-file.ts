import { PDFDocument } from "pdf-lib";
import { ValidationError } from "@/lib/errors";
import type { MergeSourceFile } from "./merge-files-to-pdf";

// Copies every page of one PDF onto the end of the merged document.
export async function appendPdfFile(merged: PDFDocument, file: MergeSourceFile): Promise<void> {
  let source: PDFDocument;
  try {
    source = await PDFDocument.load(file.bytes);
  } catch {
    throw new ValidationError(file.name + " could not be read as a PDF. A password-protected PDF cannot be merged.", {
      files: ["Could not read this PDF."],
    });
  }
  const pages = await merged.copyPages(source, source.getPageIndices());
  for (const page of pages) merged.addPage(page);
}
