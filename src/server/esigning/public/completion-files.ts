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
// Names that repeat (ignoring case) are numbered before the extension, every one of them: "A (signed) (1).pdf", "A (signed) (2).pdf".
export function completionFiles(
  documentIds: readonly string[],
  issued: IssuedForMail,
): { files: CompletionFile[]; certificateInside: boolean } {
  const wanted = new Set(documentIds);
  const docs = issued.documents.filter((doc) => wanted.has(doc.documentId));
  const certificateInside = docs.length > 0 && docs.every((doc) => doc.combined !== null);
  const picked: CompletionFile[] = docs.map((doc) => {
    const ref = doc.combined ?? doc.signed;
    return { artifactId: ref.artifactId, storedFileId: ref.storedFileId, size: ref.size, name: doc.name };
  });
  if (!certificateInside) {
    const cert = issued.certificate;
    picked.push({ artifactId: cert.artifactId, storedFileId: cert.storedFileId, size: cert.size, name: cert.name });
  }
  const keyOf = (name: string) => name.toLowerCase();
  const counts = new Map<string, number>();
  for (const file of picked) counts.set(keyOf(file.name), (counts.get(keyOf(file.name)) ?? 0) + 1);
  const seen = new Map<string, number>();
  const files = picked.map((file) => {
    const key = keyOf(file.name);
    if ((counts.get(key) ?? 0) < 2) return file;
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    const dot = file.name.lastIndexOf(".");
    const stem = dot > 0 ? file.name.slice(0, dot) : file.name;
    const ext = dot > 0 ? file.name.slice(dot) : "";
    return { ...file, name: stem + " (" + n + ")" + ext };
  });
  return { files, certificateInside };
}
