import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";

const cache = new Map<string, Promise<PDFDocumentProxy>>();

// Loads each document once. pdf.js is loaded in the browser only when a page is first drawn.
export function loadPdfDocument(src: string): Promise<PDFDocumentProxy> {
  const cached = cache.get(src);
  if (cached) return cached;
  const pending = (async () => {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.mjs", import.meta.url).toString();
    const response = await fetch(src, { credentials: "same-origin" });
    if (!response.ok) throw new Error("The PDF could not be downloaded.");
    const data = new Uint8Array(await response.arrayBuffer());
    return pdfjs.getDocument({ data }).promise;
  })();
  cache.set(src, pending);
  pending.catch(() => cache.delete(src));
  return pending;
}
