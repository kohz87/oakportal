import type { PDFDocumentProxy } from "pdfjs-dist";

// Opens a PDF to be read, with the names of its fonts. close lets go of it.
export async function openPdf(bytes: Uint8Array): Promise<{ doc: PDFDocumentProxy; OPS: Record<string, number>; close: () => Promise<void> }> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loading = pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, fontExtraProperties: true, verbosity: 0 });
  return { doc: await loading.promise, OPS: pdfjs.OPS as unknown as Record<string, number>, close: () => loading.destroy() };
}
