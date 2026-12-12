import type { PDFPageProxy, RenderTask } from "pdfjs-dist/legacy/build/pdf.mjs";
import { loadPdfDocument } from "./load-pdf-document";

export interface PdfPageJob {
  // Resolves with the page's size in PDF points as shown (rotation and crop applied); null when cancelled early.
  done: Promise<{ width: number; height: number } | null>;
  cancel: () => void;
}

// Draws one page of an envelope document into the canvas, scaled to the width, so field boxes line up with it.
// cancel() stops a draw that has not finished, so a re-render never runs on a canvas that is still drawing.
export function renderPdfPage(src: string, pageNumber: number, canvas: HTMLCanvasElement, width: number): PdfPageJob {
  let task: RenderTask | null = null;
  let stopped = false;
  const done = (async () => {
    const pdf = await loadPdfDocument(src);
    if (stopped) return null;
    const page: PDFPageProxy = await pdf.getPage(pageNumber);
    if (stopped) return null;
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: width / base.width });
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available.");
    task = page.render({ canvasContext: context, canvas, viewport });
    await task.promise;
    return { width: base.width, height: base.height };
  })();
  return {
    done,
    cancel: () => {
      stopped = true;
      task?.cancel();
    },
  };
}
