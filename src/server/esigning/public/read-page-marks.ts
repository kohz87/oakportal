import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { pdfWorkerUrl } from "@/server/vault/pdf-worker-url";
import type { ViewBox } from "./draw-signature-id";
import { drawnLines } from "./drawn-lines";

// Where the words and the horizontal lines of these pages are, by page, as shares of the page as it is shown (top-left origin). A page that cannot be read has none: signing
// never stops for it.
export async function readPageMarks(bytes: Uint8Array, pageNumbers: readonly number[]): Promise<Map<number, ViewBox[]>> {
  const marks = new Map<number, ViewBox[]>();
  if (pageNumbers.length === 0) return marks;
  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl();
    const task = pdfjs.getDocument({ data: new Uint8Array(bytes), disableFontFace: true, verbosity: 0 });
    try {
      const doc = await task.promise;
      for (const pageNumber of new Set(pageNumbers)) {
        const page = await doc.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 1 });
        const share = (corners: readonly (readonly [number, number])[]): ViewBox => {
          const at = corners.map(([x, y]) => viewport.convertToViewportPoint(x, y) as [number, number]);
          const [xs, ys] = [at.map(([x]) => x / viewport.width), at.map(([, y]) => y / viewport.height)];
          const [left, top] = [Math.min(...xs), Math.min(...ys)];
          return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
        };
        const words = (await page.getTextContent()).items.flatMap((item) => {
          if (!("str" in item) || item.str.trim() === "") return [];
          const [a, b, c, d, x, y] = item.transform as [number, number, number, number, number, number];
          const size = Math.hypot(a, b) || 1;
          // A line of underscores is ink just under the baseline only, so there is room above it.
          const [low, high] = /^[_\s]+$/.test(item.str) ? [-0.3, 0] : [-0.25, 0.8];
          const along = [(a / size) * item.width, (b / size) * item.width] as const;
          return [share([low, high].flatMap((up) => [[x + c * up, y + d * up] as const, [x + c * up + along[0], y + d * up + along[1]] as const]))];
        });
        const { fnArray, argsArray } = await page.getOperatorList();
        marks.set(pageNumber, [...words, ...drawnLines(fnArray, argsArray as unknown[][], pdfjs.OPS).map(share)]);
      }
    } finally {
      await task.destroy().catch(() => undefined);
    }
  } catch (error) {
    logUnexpectedError("esigning page marks", error);
  }
  return marks;
}
