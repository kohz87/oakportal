import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertMcpPerson } from "./assert-mcp-person";
import { revokeAgentTokenSchema } from "./schemas";

// Revokes a token at once. A Score connection that used it is disconnected in the same transaction.
export async function revokeAgentToken(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(revokeAgentTokenSchema, input);
  assertMcpPerson(ctx);
  await requirePermission(ctx, "mcp", "delete");
  const scoped = getScopedDb(ctx);
  const token = await scoped.agentToken.findFirst({
    where: { id: data.tokenId, revokedAt: null },
    select: { id: true, name: true },
  });
  if (!token) throw new NotFoundError("That token is already revoked or does not exist.");
  await scoped.$transaction(async (tx) => {
    await tx.agentToken.updateMany({ where: { id: token.id }, data: { revokedAt: new Date() } });
    await tx.scoreConnection.updateMany({
      where: { tokenId: token.id },
      data: { status: "DISCONNECTED", tokenId: null, connectedAt: null },
    });
    await writeAudit(tx, ctx, {
      action: "AGENT_TOKEN_REVOKED",
      resource: "mcp",
      resourceId: token.id,
      summary: "Revoked agent token " + token.name,
    });
  });
  return { id: token.id };
}
