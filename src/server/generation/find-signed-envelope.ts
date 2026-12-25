import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadCurrentSignings } from "./load-current-signings";

export interface SignedEnvelope {
  completedAt: Date;
  /** The stored file of the signed copy of this document, or null when the signed PDF has not been issued yet. */
  signedFileId: string | null;
}

// The newest completed e-signing envelope that contains this generated document: when everyone finished signing,
// and the signed PDF issued for the document (from the envelope's current artifact version). Null when it was never signed,
// when the person cannot read e-signing, or when what was signed is an older text than the document has now (loadCurrentSignings). Reads only.
export async function findSignedEnvelope(
  ctx: Ctx,
  doc: { id: string; unfinalizedAt: Date | null },
): Promise<SignedEnvelope | null> {
  if (!(await hasPermission(ctx, "esigning", "read"))) return null;
  const signing = (await loadCurrentSignings(ctx, [doc])).get(doc.id);
  if (!signing?.completedAt) return null;
  const artifact =
    signing.currentArtifactVersion === null
      ? null
      : await getScopedDb(ctx).esigningIssuedArtifact.findFirst({
          where: { envelopeId: signing.envelopeId, kind: "SIGNED_DOCUMENT", version: signing.currentArtifactVersion, document: { generatedDocumentId: doc.id } },
          select: { storedFileId: true },
        });
  return { completedAt: signing.completedAt, signedFileId: artifact?.storedFileId ?? null };
}
