import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import type { BuiltAgentToken } from "@/lib/mcp/token/build-agent-token";

export interface InsertAgentTokenInput {
  name: string;
  scopes: string[];
  expiresAt: Date | null;
  createdById: string;
  built: BuiltAgentToken;
  auditSummary: string;
}

// Stores a token's hash and prefix and its audit entry in one transaction. The clear token is never passed in here.
export async function insertAgentToken(ctx: Ctx, input: InsertAgentTokenInput) {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const row = await tx.agentToken.create({
      data: {
        workspaceId: ctx.workspaceId,
        name: input.name,
        tokenHash: input.built.hash,
        tokenPrefix: input.built.prefix,
        scopes: input.scopes,
        createdById: input.createdById,
        expiresAt: input.expiresAt,
      } satisfies Prisma.AgentTokenUncheckedCreateInput,
      select: { id: true, name: true, tokenPrefix: true, scopes: true, expiresAt: true },
    });
    await writeAudit(tx, ctx, {
      action: "AGENT_TOKEN_CREATED",
      resource: "mcp",
      resourceId: row.id,
      summary: input.auditSummary,
      after: { name: row.name, scopes: row.scopes, expiresAt: row.expiresAt?.toISOString() ?? null },
    });
    return row;
  });
}
