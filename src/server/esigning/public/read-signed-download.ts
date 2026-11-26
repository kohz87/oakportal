import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { getScopedDb } from "@/lib/db/scoped";
import { readStoredFile } from "@/lib/storage/read-file";
import { checkDownloadSignature } from "./check-download-signature";
import { certificateCtx } from "./public-ctx-for-certificate";
import { resolveCertificateById } from "./resolve-certificate-by-id";

export interface SignedDownload {
  name: string;
  type: string;
  bytes: Uint8Array;
}

// The bytes behind a download link from a completion mail. Null for anything that does not check out: a bad or
// expired signature, an unknown certificate, or an artifact that is not part of this certificate's current version.
export async function readSignedDownload(input: {
  certificateId: string;
  artifactId: string;
  expiresAt: string;
  signature: string;
  now: Date;
}): Promise<SignedDownload | null> {
  if (!checkDownloadSignature(getEncryptionKey(), input.artifactId, input.expiresAt, input.signature, input.now.getTime())) return null;
  const link = await resolveCertificateById(input.certificateId);
  if (!link) return null;
  const ctx = certificateCtx(link.workspaceId, link.envelopeId);
  const scoped = getScopedDb(ctx);
  const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: link.envelopeId }, select: { currentArtifactVersion: true } });
  if (!envelope || envelope.currentArtifactVersion === null) return null;
  const artifact = await scoped.esigningIssuedArtifact.findFirst({
    where: { id: input.artifactId, envelopeId: link.envelopeId, version: envelope.currentArtifactVersion },
    select: { storedFileId: true },
  });
  if (!artifact) return null;
  const { file, bytes } = await readStoredFile(ctx, artifact.storedFileId);
  return { name: file.name, type: file.mimeType, bytes };
}
