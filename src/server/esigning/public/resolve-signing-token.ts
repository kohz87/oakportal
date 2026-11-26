// CONTRACTS.md section 2: the one sanctioned raw read for a signing link. A public link carries no workspace, so the
// token hash is the only key. Only the workspace, envelope and recipient ids leave this function. eslint.config.mjs
// must allow the raw client in this file only.
import { db } from "@/lib/db/client";
import { hashAccessToken } from "./hash-access-token";

export interface ResolvedSigningToken {
  workspaceId: string;
  envelopeId: string;
  recipientId: string;
}

export async function resolveSigningToken(token: string): Promise<ResolvedSigningToken | null> {
  if (token.length < 20 || token.length > 200) return null;
  const row = await db.esigningEnvelopeRecipient.findUnique({
    where: { accessTokenHash: hashAccessToken(token) },
    select: { id: true, workspaceId: true, envelopeId: true },
  });
  return row ? { workspaceId: row.workspaceId, envelopeId: row.envelopeId, recipientId: row.id } : null;
}
