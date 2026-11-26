import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import type { ScopedTx } from "@/server/pipelines/scoped-tx";
import type { BuiltAgentToken } from "@/lib/mcp/token/build-agent-token";

export interface InsertAgentTokenInput {
  name: string;
  scopes: string[];
  expiresAt: Date | null;
  createdById: string;
  built: BuiltAgentToken;
  auditSummary: string;
}

// Stores a token's hash and prefix and its audit entry inside a transaction the caller holds. The clear token is
// never passed in here.
export async function insertAgentTokenIn(tx: ScopedTx, ctx: Ctx, input: InsertAgentTokenInput) {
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
}
