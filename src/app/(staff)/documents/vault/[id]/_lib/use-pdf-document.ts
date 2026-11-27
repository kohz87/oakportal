import { useEffect, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";

export interface PdfDocumentState {
  doc: PDFDocumentProxy | null;
  error: string | null;
}

// Loads a PDF in the browser with pdf.js, once per viewer. A null url loads nothing. The library is imported here,
// never on the server.
export function usePdfDocument(url: string | null): PdfDocumentState {
  const [state, setState] = useState<PdfDocumentState>({ doc: null, error: null });
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    let destroy: (() => Promise<void>) | null = null;
    void (async () => {
      try {
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.mjs", import.meta.url).toString();
        const task = pdfjs.getDocument({ url, withCredentials: true });
        destroy = () => task.destroy();
        const doc = await task.promise;
        if (cancelled) return;
        setState({ doc, error: null });
      } catch {
        if (!cancelled) setState({ doc: null, error: "This file cannot be shown here. Download it instead." });
      }
    })();
    return () => {
      cancelled = true;
      void destroy?.();
    };
  }, [url]);
  return state;
}
