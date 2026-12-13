import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import type { CompletedFiles } from "./completed-files";
import type { ListedDocument } from "./load-envelope-document-list";

// What the list offers for a completed envelope: the same files as the envelope page, under the same names. A document with a
// finished file lists that instead of its original, then the certificate (when not already inside every file) and any package.
// A package stands for all the originals, so they are listed only when no finished file holds the documents. Pure.
export function finishedDocumentList(originals: readonly ListedDocument[], files: CompletedFiles): ListedDocument[] {
  const listed = (file: CompletedFiles["others"][number], id: string): ListedDocument => ({ id, name: maskIdText(file.name), blocked: null, artifactId: file.artifactId });
  const finished = new Map(files.documents.map((file) => [file.documentId, file]));
  const documents = files.others.length > 0 ? [] : originals.map((original) => {
    const file = finished.get(original.id);
    return file ? listed(file, original.id) : original;
  });
  const extra = [...(files.certificate && files.showCertificate ? [files.certificate] : []), ...files.others];
  return [...documents, ...extra.map((file) => listed(file, file.artifactId))];
}
