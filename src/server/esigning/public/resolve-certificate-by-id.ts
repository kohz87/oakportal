// CONTRACTS.md section 2: the public certificate check looks an envelope up by its certificate id with the raw client.
// A public link carries no workspace, so the id is the only key. Only the workspace and envelope ids leave this
// function. eslint.config.mjs must allow the raw client in this file only.
import { db } from "@/lib/db/client";

export async function resolveCertificateById(certificateId: string): Promise<{ workspaceId: string; envelopeId: string } | null> {
  const row = await db.esigningEnvelope.findUnique({
    where: { certificateId },
    select: { id: true, workspaceId: true },
  });
  return row ? { workspaceId: row.workspaceId, envelopeId: row.id } : null;
}
