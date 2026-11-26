import { readImageSize } from "./image-size";
import { readPdfPages } from "./read-pdf-pages";
import type { VaultKind } from "./vault-constants";
import type { UploadPageSet } from "./vault-types";

// Page rows for a new file. Images count as one page; Word and Excel files have no pages here.
export async function buildUploadPages(kind: VaultKind, bytes: Uint8Array): Promise<UploadPageSet> {
  if (kind === "PNG" || kind === "JPEG") {
    const size = readImageSize(kind, bytes);
    return {
      kind,
      pageCount: 1,
      pages: [{ pageNumber: 1, widthPx: size.width, heightPx: size.height, rotationDeg: 0, text: null }],
      isEncryptedPdf: false,
      failure: null,
    };
  }
  if (kind === "DOCX" || kind === "XLSX") {
    return { kind, pageCount: null, pages: [], isEncryptedPdf: false, failure: null };
  }
  const read = await readPdfPages(bytes);
  if (read.kind === "encrypted") {
    return { kind, pageCount: null, pages: [], isEncryptedPdf: true, failure: "This PDF is password protected." };
  }
  if (read.kind === "unreadable") {
    return { kind, pageCount: null, pages: [], isEncryptedPdf: false, failure: "This PDF could not be read." };
  }
  return { kind, pageCount: read.pageCount, pages: read.pages, isEncryptedPdf: false, failure: null };
}
