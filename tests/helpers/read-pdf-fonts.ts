import { PDFDict, PDFDocument, PDFName } from "pdf-lib";

// How many pages a PDF has, and the names of the fonts inside it.
export async function readPdfFonts(bytes: Uint8Array): Promise<{ pages: number; fonts: string[] }> {
  const pdf = await PDFDocument.load(bytes);
  const fonts = pdf.context.enumerateIndirectObjects().flatMap(([, object]) => (object instanceof PDFDict && object.has(PDFName.of("FontFile2")) ? [String(object.get(PDFName.of("FontName"))).replace(/^\/[A-Z]+\+/, "")] : []));
  return { pages: pdf.getPageCount(), fonts: [...new Set(fonts)].sort() };
}
