// CONTRACTS.md section 2: the public certificate check looks an envelope up by its certificate id, or by the id of one of its signatures, with the raw client.
// A public link carries no workspace, so the id is the only key. Only the workspace and envelope ids leave this
// function. eslint.config.mjs must allow the raw client in this file only.
import { db } from "@/lib/db/client";
import { isSignatureId } from "./is-signature-id";

export async function resolveCertificateById(id: string): Promise<{ workspaceId: string; envelopeId: string } | null> {
  if (isSignatureId(id)) {
    return db.esigningEnvelopeRecipient.findUnique({ where: { signatureId: id }, select: { envelopeId: true, workspaceId: true } });
  }
  const row = await db.esigningEnvelope.findUnique({
    where: { certificateId: id },
    select: { id: true, workspaceId: true },
  });
  return row ? { workspaceId: row.workspaceId, envelopeId: row.id } : null;
}
