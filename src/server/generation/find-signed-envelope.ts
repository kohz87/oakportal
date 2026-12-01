import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

export interface SignedEnvelope {
  completedAt: Date;
  /** The stored file of the signed copy of this document, or null when the signed PDF has not been issued yet. */
  signedFileId: string | null;
}

// The newest completed e-signing envelope that contains this generated document: when everyone finished signing,
// and the signed PDF issued for the document (from the envelope's current artifact version). Null when it was never signed,
// when the person cannot read e-signing, or when the document was added to the envelope before its last unlock (the signed
// copy is then an older text than the document, however late the signers finished). Reads only.
export async function findSignedEnvelope(
  ctx: Ctx,
  doc: { id: string; unfinalizedAt: Date | null },
): Promise<SignedEnvelope | null> {
  if (!(await hasPermission(ctx, "esigning", "read"))) return null;
  const db = getScopedDb(ctx);
  const envelope = await db.esigningEnvelope.findFirst({
    where: { status: "COMPLETED", completedAt: { not: null }, deletedAt: null, documents: { some: { generatedDocumentId: doc.id, ...(doc.unfinalizedAt ? { createdAt: { gt: doc.unfinalizedAt } } : {}) } } },
    orderBy: [{ completedAt: "desc" }, { id: "desc" }],
    select: { id: true, completedAt: true, currentArtifactVersion: true },
  });
  if (!envelope?.completedAt) return null;
  const artifact =
    envelope.currentArtifactVersion === null
      ? null
      : await db.esigningIssuedArtifact.findFirst({
          where: { envelopeId: envelope.id, kind: "SIGNED_DOCUMENT", version: envelope.currentArtifactVersion, document: { generatedDocumentId: doc.id } },
          select: { storedFileId: true },
        });
  return { completedAt: envelope.completedAt, signedFileId: artifact?.storedFileId ?? null };
}
