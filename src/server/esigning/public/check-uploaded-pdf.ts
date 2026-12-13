import { createHash } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface PdfCheckResult {
  matched: boolean;
  fileName: string | null;
}

// Compares the sha256 of an uploaded PDF with the signed copies issued for the envelope, with or without the certificate at
// the end (current version only).
export async function checkUploadedPdf(ctx: Ctx, bytes: Uint8Array): Promise<PdfCheckResult> {
  const envelopeId = ctx.linkId ?? "";
  const sha = createHash("sha256").update(bytes).digest("hex");
  const scoped = getScopedDb(ctx);
  const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { currentArtifactVersion: true } });
  if (!envelope || envelope.currentArtifactVersion === null) return { matched: false, fileName: null };
  const artifact = await scoped.esigningIssuedArtifact.findFirst({
    where: { envelopeId, kind: { in: ["SIGNED_DOCUMENT", "DOCUMENT_WITH_CERTIFICATE"] }, version: envelope.currentArtifactVersion, sha256: sha },
    select: { documentId: true },
  });
  if (!artifact || !artifact.documentId) return { matched: false, fileName: null };
  const doc = await scoped.esigningEnvelopeDocument.findFirst({ where: { id: artifact.documentId }, select: { fileName: true } });
  return { matched: true, fileName: doc?.fileName ?? null };
}
