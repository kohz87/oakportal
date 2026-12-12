import { certificateFileName } from "./certificate-file-name";
import { signedCopyName } from "./signed-copy-name";
import { currentArtifactVersion } from "./current-artifact-version";
import { uniqueFileNames } from "./unique-file-names";

export interface CompletedFileInput {
  documents: readonly { id: string; fileName: string }[]; // in envelope order
  certificateId: string;
  // fileName is null when there is no stored file row (imported or deleted).
  artifacts: readonly {
    id: string;
    kind: string;
    documentId: string | null;
    version: number;
    byteSize: number;
    fileName: string | null;
  }[];
  currentArtifactVersion: number | null;
  pdfGenerationStatus: string | null;
}

export interface CompletedFile {
  artifactId: string;
  documentId: string | null;
  kind: string;
  name: string;
  byteSize: number;
}

export interface CompletedFiles {
  documents: CompletedFile[];
  certificate: CompletedFile | null;
  // Whether the certificate is worth a row of its own: it is missing from the documents' combined files, or there are none.
  showCertificate: boolean;
  others: CompletedFile[];
}

type Artifact = CompletedFileInput["artifacts"][number];
interface Entry {
  artifact: Artifact;
  fallback: string;
  documentId: string | null;
}

const PACKAGE_KINDS = ["PACKAGE_DOCUMENTS", "PACKAGE_DOCUMENTS_WITH_CERTIFICATE"];
const NOTHING: CompletedFiles = { documents: [], certificate: null, showCertificate: false, others: [] };

// The files a person can download for a completed envelope: one per document (the combined file with the certificate when it
// exists, else the signed copy), the certificate, and imported packages only when no document has a file. Only the envelope's
// current version is used when some file has it; otherwise the highest version of each file. Pure and client-safe.
export function completedFiles(input: CompletedFileInput): CompletedFiles {
  const status = input.pdfGenerationStatus;
  if (status === "PENDING" || status === "PROCESSING" || status === "FAILED") return NOTHING;
  const version = currentArtifactVersion(input);
  const pick = (kind: string, documentId: string | null): Artifact | null =>
    input.artifacts
      .filter((a) => a.kind === kind && a.documentId === documentId && (version === null || a.version === version))
      .sort((a, b) => b.version - a.version)[0] ?? null;

  const documentEntries: Entry[] = [];
  for (const document of input.documents) {
    const artifact = pick("DOCUMENT_WITH_CERTIFICATE", document.id) ?? pick("SIGNED_DOCUMENT", document.id);
    if (artifact) documentEntries.push({ artifact, fallback: signedCopyName(document.fileName), documentId: document.id });
  }
  const certificateArtifact = pick("CERTIFICATE", null);
  const certificateEntry: Entry | null = certificateArtifact
    ? { artifact: certificateArtifact, fallback: certificateFileName(input.certificateId), documentId: null }
    : null;
  const otherEntries: Entry[] = [];
  if (documentEntries.length === 0) {
    for (const kind of PACKAGE_KINDS) {
      const artifact = pick(kind, null);
      if (artifact) otherEntries.push({ artifact, fallback: "Signed documents.pdf", documentId: null });
    }
  }

  const ordered = [...documentEntries, ...(certificateEntry ? [certificateEntry] : []), ...otherEntries];
  const names = uniqueFileNames(ordered.map((entry) => entry.artifact.fileName || entry.fallback));
  const toFile = (entry: Entry, index: number): CompletedFile => ({
    artifactId: entry.artifact.id,
    documentId: entry.documentId,
    kind: entry.artifact.kind,
    name: names[index] ?? entry.fallback,
    byteSize: entry.artifact.byteSize,
  });
  const documents = documentEntries.map(toFile);
  const certificate = certificateEntry ? toFile(certificateEntry, documentEntries.length) : null;
  const others = otherEntries.map((entry, index) => toFile(entry, documentEntries.length + (certificateEntry ? 1 : 0) + index));
  const showCertificate = certificate !== null && (documentEntries.length === 0 || documentEntries.some((e) => e.artifact.kind !== "DOCUMENT_WITH_CERTIFICATE"));
  return { documents, certificate, showCertificate, others };
}
