import { formatDateTime } from "@/lib/time/format";
import { artifactKindLabel } from "./artifact-kind-label";
import type { EnvelopeView } from "./envelope-types";
import { shortenFileName } from "./shorten-file-name";

export interface IssuedFile {
  id: string;
  kind: string;
  documentId: string | null;
  /** Short wording for lists and the header: the kind and the shortened file name. */
  label: string;
  /** The same wording with the whole file name, for the accessible name. */
  fullName: string;
  /** The tooltip: the full name, the time it was made and its size. */
  title: string;
  href: string;
}

const SIGNED_KINDS = ["SIGNED_DOCUMENT", "CERTIFICATE", "DOCUMENT_WITH_CERTIFICATE"];

// The files an envelope has issued, for people to open. Nothing is listed while the files are being made or after a
// failed run, so the leftovers of a failed run are never offered. When a signed copy or certificate has been re-made, only
// its current version is listed; an envelope with no recorded current version lists all of them, with the version named.
export function issuedFiles(envelope: Pick<EnvelopeView, "id" | "artifacts" | "documents" | "currentArtifactVersion" | "pdfGenerationStatus">): IssuedFile[] {
  if (envelope.pdfGenerationStatus === "PENDING" || envelope.pdfGenerationStatus === "PROCESSING" || envelope.pdfGenerationStatus === "FAILED") return [];
  const current = envelope.currentArtifactVersion;
  const kept = envelope.artifacts.filter((artifact) => {
    if (!SIGNED_KINDS.includes(artifact.kind)) return true;
    if (current === null || current === undefined) return true;
    const ofKind = envelope.artifacts.filter((other) => other.kind === artifact.kind);
    if (!ofKind.some((other) => other.version === current)) return true;
    return artifact.version === current;
  });
  // The signed copy with the certificate at the end is what the mail carries; beside its plain signed copy it is not listed
  // again. A document that has only the combined file (as an imported envelope may) still shows it.
  const listed = kept.filter(
    (artifact) =>
      artifact.kind !== "DOCUMENT_WITH_CERTIFICATE" ||
      !kept.some((other) => other.kind === "SIGNED_DOCUMENT" && other.documentId === artifact.documentId && other.version === artifact.version),
  );
  const used = listed.map((artifact) => {
    const name = envelope.documents.find((document) => document.id === artifact.documentId)?.fileName;
    const sameDocument = listed.filter((other) => other.kind === artifact.kind && other.documentId === artifact.documentId).length;
    const versionText = SIGNED_KINDS.includes(artifact.kind) && sameDocument > 1 ? " · version " + artifact.version : "";
    const fullName = artifactKindLabel(artifact.kind) + (name ? ": " + name : "") + versionText;
    const label = artifactKindLabel(artifact.kind) + (name ? ": " + shortenFileName(name) : "") + versionText;
    return {
      id: artifact.id,
      kind: artifact.kind,
      documentId: artifact.documentId,
      label,
      fullName,
      title: fullName + " · " + formatDateTime(artifact.createdAt) + " · " + Math.max(1, Math.round(artifact.byteSize / 1024)) + " KB",
      href: "/documents/esigning/" + envelope.id + "/artifacts/" + artifact.id + "/file",
    };
  });
  // Two files that still read the same get a number, in document order, on the label and the full name, so each entry
  // can be told apart by sight and by a screen reader.
  const orderOf = (file: IssuedFile) => envelope.documents.findIndex((document) => document.id === file.documentId);
  return used.map((file) => {
    const same = used.filter((other) => other.label === file.label).sort((a, b) => orderOf(a) - orderOf(b));
    if (same.length < 2) return file;
    const number = " (" + (same.indexOf(file) + 1) + ")";
    return { ...file, label: file.label + number, fullName: file.fullName + number };
  });
}
