import type { NewVaultPage } from "./vault-types";
import { readPdfPage } from "./read-pdf-page";

export type PdfReadResult =
  | { kind: "ok"; pageCount: number; pages: NewVaultPage[] }
  | { kind: "encrypted" }
  | { kind: "unreadable" };

// Reads page count and per-page text with pdf.js (legacy build, runs without a worker on the server).
// The loading task is destroyed in every case, so the parsed document is released. Encrypted files are reported.
export async function readPdfPages(bytes: Uint8Array): Promise<PdfReadResult> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // A plain Uint8Array copy: pdf.js rejects a Buffer, which is what the disk storage provider returns.
  const task = pdfjs.getDocument({ data: new Uint8Array(bytes), disableFontFace: true, verbosity: 0 });
  try {
    const doc = await task.promise;
    const pages: NewVaultPage[] = [];
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
      pages.push(await readPdfPage(doc, pageNumber));
    }
    return { kind: "ok", pageCount: doc.numPages, pages };
  } catch (err) {
    return (err as { name?: string }).name === "PasswordException" ? { kind: "encrypted" } : { kind: "unreadable" };
  } finally {
    await task.destroy().catch(() => undefined);
  }
}
