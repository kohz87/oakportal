import { uniqueFileNames } from "../unique-file-names";

export interface IssuedFileRef {
  artifactId: string;
  storedFileId: string;
  size: number;
}

export interface IssuedForMail {
  documents: { documentId: string; name: string; signed: IssuedFileRef; combined: IssuedFileRef | null }[];
  certificate: IssuedFileRef & { name: string };
}

export interface CompletionFile extends IssuedFileRef {
  name: string;
}

// The files one completion mail carries: each wanted document as its combined file (signed copy with the certificate at the end)
// when it has one, else its plain signed copy. The certificate is added once, last, only when some document lacks a combined file.
// Names that repeat (ignoring case) are numbered as the envelope page, zip and download number them: the first keeps its name, the
// next is "A (signed) (2).pdf". The names are worked out over every file of the envelope, so one file has one name everywhere,
// also for a person who gets only some documents.
export function completionFiles(
  documentIds: readonly string[],
  issued: IssuedForMail,
): { files: CompletionFile[]; certificateInside: boolean } {
  const names = uniqueFileNames([...issued.documents.map((doc) => doc.name), issued.certificate.name]);
  const wanted = new Set(documentIds);
  const docs = issued.documents.map((doc, index) => ({ doc, name: names[index]! })).filter(({ doc }) => wanted.has(doc.documentId));
  const certificateInside = docs.length > 0 && docs.every(({ doc }) => doc.combined !== null);
  const files: CompletionFile[] = docs.map(({ doc, name }) => {
    const ref = doc.combined ?? doc.signed;
    return { artifactId: ref.artifactId, storedFileId: ref.storedFileId, size: ref.size, name };
  });
  if (!certificateInside) {
    const cert = issued.certificate;
    files.push({ artifactId: cert.artifactId, storedFileId: cert.storedFileId, size: cert.size, name: names[issued.documents.length]! });
  }
  return { files, certificateInside };
}
