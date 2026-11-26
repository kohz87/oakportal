// eslint.config.mjs allows the raw client in this one file: the only place that reads a request by token hash.
import { db } from "@/lib/db/client";
import { hashRequestToken } from "../hash-request-token";

export interface ResolvedRequestLink {
  workspaceId: string;
  requestId: string;
}

// The one raw read of a business table, and the only place a public link is looked up. A link carries no workspace,
// so the token hash is the only key there is. Only the workspace and request id leave this function; everything else
// is read through a client-link ctx. Staff code never calls this.
export async function resolveRequestByToken(token: string): Promise<ResolvedRequestLink | null> {
  if (token.length < 20 || token.length > 200) return null;
  const row = await db.clientRequest.findUnique({
    where: { publicTokenHash: hashRequestToken(token) },
    select: { id: true, workspaceId: true },
  });
  return row ? { workspaceId: row.workspaceId, requestId: row.id } : null;
}
