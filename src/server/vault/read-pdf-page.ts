import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { cleanPageText } from "./read-pdf-text";
import type { NewVaultPage } from "./vault-types";

// Size, rotation and text of one PDF page.
export async function readPdfPage(doc: PDFDocumentProxy, pageNumber: number): Promise<NewVaultPage> {
  const page = await doc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const joined = content.items.map((item) => ("str" in item ? item.str : "")).join(" ");
  return {
    pageNumber,
    widthPx: Math.round(viewport.width),
    heightPx: Math.round(viewport.height),
    rotationDeg: page.rotate,
    text: cleanPageText(joined),
  };
}
