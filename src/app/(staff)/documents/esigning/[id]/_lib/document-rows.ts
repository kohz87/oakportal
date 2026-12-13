import type { CompletedFiles } from "@/server/esigning/completed-files";
import { formatBytes } from "@/lib/backup/format-bytes";
import type { EnvelopeView } from "./envelope-types";
import { joinDetailParts } from "./join-detail-parts";

export interface DocumentRow {
  key: string;
  name: string;
  detail: string;
  previewHref: string;
  downloadHref: string;
  originalHref?: string;
}

// The rows of the Documents card. A finished file (the combined or signed copy, the certificate, a package) is listed under its
// own name with its own links; a document with no finished file (not completed, or the run failed) lists the original. Pure.
export function documentRows(envelope: Pick<EnvelopeView, "id" | "documents">, files: CompletedFiles | null): DocumentRow[] {
  const base = "/documents/esigning/" + envelope.id;
  const finished = new Map((files?.documents ?? []).map((file) => [file.documentId, file]));
  const rows: DocumentRow[] = envelope.documents.map((document) => {
    const pages = document.pageCount > 0 ? document.pageCount + (document.pageCount === 1 ? " page" : " pages") : null;
    const file = finished.get(document.id);
    if (file) {
      const size = file.byteSize > 0 ? formatBytes(file.byteSize) : null;
      // A combined file is longer than the stored page count, which is the original's: say so rather than give a wrong number.
      const combined = file.kind === "DOCUMENT_WITH_CERTIFICATE";
      const pageText = combined ? (pages ? pages + " plus the certificate" : "Certificate included") : pages;
      return {
        key: "doc:" + document.id,
        name: file.name,
        detail: joinDetailParts([pageText, size]),
        previewHref: base + "/artifacts/" + file.artifactId + "/file?inline=1",
        downloadHref: base + "/artifacts/" + file.artifactId + "/file",
        originalHref: base + "/documents/" + document.id + "/file?download=1",
      };
    }
    const size = document.fileSize && document.fileSize > 0 ? formatBytes(document.fileSize) : null;
    return {
      key: "doc:" + document.id,
      name: document.fileName,
      detail: joinDetailParts([pages, size]),
      previewHref: base + "/documents/" + document.id + "/file",
      downloadHref: base + "/documents/" + document.id + "/file?download=1",
    };
  });
  const extra = files ? [...(files.certificate && files.showCertificate ? [files.certificate] : []), ...files.others] : [];
  for (const file of extra) {
    const size = file.byteSize > 0 ? formatBytes(file.byteSize) : null;
    rows.push({
      key: "file:" + file.artifactId,
      name: file.name,
      detail: joinDetailParts([size]),
      previewHref: base + "/artifacts/" + file.artifactId + "/file?inline=1",
      downloadHref: base + "/artifacts/" + file.artifactId + "/file",
    });
  }
  return rows;
}
