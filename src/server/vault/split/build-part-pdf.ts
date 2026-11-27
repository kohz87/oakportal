import { PDFDocument } from "pdf-lib";
import type { PageRange } from "./split-types";

// A new PDF holding only the pages of one range, copied from the loaded original.
export async function buildPartPdf(source: PDFDocument, range: PageRange): Promise<Uint8Array> {
  const part = await PDFDocument.create();
  const indices = Array.from({ length: range.to - range.from + 1 }, (_, i) => range.from - 1 + i);
  const pages = await part.copyPages(source, indices);
  for (const page of pages) part.addPage(page);
  return part.save();
}
