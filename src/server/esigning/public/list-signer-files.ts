import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { completedFiles } from "@/server/esigning/completed-files";
import { documentIdsForCopy } from "./document-ids-for-copy";

export interface SignerFile {
  artifactId: string;
  name: string;
  byteSize: number;
}

const PACKAGE_KINDS = ["PACKAGE_DOCUMENTS", "PACKAGE_DOCUMENTS_WITH_CERTIFICATE"];

// The files one signer may download, named as the completion screens name them. Documents the signer may not see are
// dropped before naming, so the numbering of duplicate names reveals nothing. Packages are listed only when every document
// is allowed. Order: documents, the certificate when shown, then packages.
export async function listSignerFiles(
  ctx: Ctx,
  envelope: { id: string; certificateId: string; currentArtifactVersion: number | null; pdfGenerationStatus: string | null },
  recipient: { id: string; type: string },
): Promise<SignerFile[]> {
  const scoped = getScopedDb(ctx);
  const [documents, assignments, artifacts] = await Promise.all([
    scoped.esigningEnvelopeDocument.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true, fileName: true, visibility: true },
      orderBy: { sortOrder: "asc" },
    }),
    scoped.esigningRecipientDocument.findMany({ where: { envelopeId: envelope.id }, select: { recipientId: true, documentId: true } }),
    scoped.esigningIssuedArtifact.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true, kind: true, documentId: true, version: true, byteSize: true, storedFileId: true },
    }),
  ]);
  const allowed = new Set(documentIdsForCopy(recipient, documents, assignments));
  const allDocumentsAllowed = documents.every((doc) => allowed.has(doc.id));
  const kept = artifacts.filter((artifact) => {
    if (artifact.documentId !== null) return allowed.has(artifact.documentId);
    if (artifact.kind === "CERTIFICATE") return true;
    return allDocumentsAllowed && PACKAGE_KINDS.includes(artifact.kind);
  });
  const storedIds = [...new Set(kept.map((artifact) => artifact.storedFileId))];
  const storedFiles = storedIds.length
    ? await scoped.storedFile.findMany({ where: { id: { in: storedIds } }, select: { id: true, name: true } })
    : [];
  const names = new Map(storedFiles.map((file) => [file.id, file.name]));
  const listed = completedFiles({
    documents: documents.filter((doc) => allowed.has(doc.id)),
    certificateId: envelope.certificateId,
    artifacts: kept.map((artifact) => ({
      id: artifact.id,
      kind: artifact.kind,
      documentId: artifact.documentId,
      version: artifact.version,
      byteSize: artifact.byteSize,
      fileName: names.get(artifact.storedFileId) ?? null,
    })),
    currentArtifactVersion: envelope.currentArtifactVersion,
    pdfGenerationStatus: envelope.pdfGenerationStatus,
  });
  return [
    ...listed.documents,
    ...(listed.certificate && listed.showCertificate ? [listed.certificate] : []),
    ...listed.others,
  ].map((file) => ({ artifactId: file.artifactId, name: file.name, byteSize: file.byteSize }));
}
