import { pdfWorkerUrl } from "@/server/vault/pdf-worker-url";
import { groupTextLines } from "./group-text-lines";
import type { PageLines } from "./placement-types";

// The text of the last pages of a PDF with positions (points, top-left origin), grouped into lines. Scanned pages have no lines.
// Read with pdf.js (legacy build, no worker on the server); the loading task is destroyed in every case.
export async function readPageLines(bytes: Uint8Array, maxPages = 100): Promise<PageLines[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl();
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes), disableFontFace: true, verbosity: 0 });
  try {
    const doc = await task.promise;
    const first = Math.max(1, doc.numPages - maxPages + 1);
    const pages: PageLines[] = [];
    for (let pageNumber = first; pageNumber <= doc.numPages; pageNumber += 1) {
      const page = await doc.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const items = content.items.flatMap((item) => {
        if (!("str" in item)) return [];
        const [x, y] = viewport.convertToViewportPoint(item.transform[4] ?? 0, item.transform[5] ?? 0);
        return [{ x: x ?? 0, y: y ?? 0, width: item.width, text: item.str }];
      });
      pages.push({
        pageNumber,
        width: viewport.width,
        height: viewport.height,
        lines: groupTextLines(items),
      });
    }
    return pages;
  } finally {
    await task.destroy().catch(() => undefined);
  }
}
