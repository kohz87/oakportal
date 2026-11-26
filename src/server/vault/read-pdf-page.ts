import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { cleanPageText } from "./read-pdf-text";
import type { NewVaultPage } from "./vault-types";

// Size, rotation and text of one PDF page. With withText false the text is left out (text is null).
export async function readPdfPage(doc: PDFDocumentProxy, pageNumber: number, withText = true): Promise<NewVaultPage> {
  const page = await doc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1 });
  let text: string | null = null;
  if (withText) {
    const content = await page.getTextContent();
    text = cleanPageText(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
  }
  return {
    pageNumber,
    widthPx: Math.round(viewport.width),
    heightPx: Math.round(viewport.height),
    rotationDeg: page.rotate,
    text,
  };
}
