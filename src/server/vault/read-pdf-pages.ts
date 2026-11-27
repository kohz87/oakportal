import type { NewVaultPage } from "./vault-types";
import { pdfWorkerUrl } from "./pdf-worker-url";
import { readPdfPage } from "./read-pdf-page";

export type PdfReadResult =
  // textTruncated: some pages were stored without text because the file passed the page or time limit.
  | { kind: "ok"; pageCount: number; pages: NewVaultPage[]; textTruncated: boolean }
  | { kind: "encrypted" }
  | { kind: "unreadable" };

// Text is read for at most this many pages, and for at most this long in total; the rest are stored without text.
export const PDF_TEXT_PAGE_LIMIT = 500;
export const PDF_TEXT_TIME_LIMIT_MS = 20_000;

// Reads page count and per-page text with pdf.js (legacy build, runs without a worker on the server).
// The loading task is destroyed in every case, so the parsed document is released. Encrypted files are reported.
// Past the page or time limit, pages keep their number and size (once the time is up, the size of the last page
// read) but have no text, and textTruncated is set.
export async function readPdfPages(bytes: Uint8Array): Promise<PdfReadResult> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl();
  // A plain Uint8Array copy: pdf.js rejects a Buffer, which is what the disk storage provider returns.
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes), disableFontFace: true, verbosity: 0 });
  try {
    const doc = await task.promise;
    const deadline = Date.now() + PDF_TEXT_TIME_LIMIT_MS;
    const pages: NewVaultPage[] = [];
    let textTruncated = false;
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
      const last = pages[pages.length - 1];
      if (Date.now() >= deadline && last) {
        textTruncated = true;
        pages.push({ ...last, pageNumber, text: null });
        continue;
      }
      const withText = pageNumber <= PDF_TEXT_PAGE_LIMIT;
      if (!withText) textTruncated = true;
      pages.push(await readPdfPage(doc, pageNumber, withText));
    }
    return { kind: "ok", pageCount: doc.numPages, pages, textTruncated };
  } catch (err) {
    return (err as { name?: string }).name === "PasswordException" ? { kind: "encrypted" } : { kind: "unreadable" };
  } finally {
    await task.destroy().catch(() => undefined);
  }
}
