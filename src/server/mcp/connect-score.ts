import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { ConflictError, ValidationError } from "@/lib/errors";
import { buildAgentToken } from "@/lib/mcp/token/build-agent-token";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertMcpPerson } from "./assert-mcp-person";
import { enabledToolNames } from "./enabled-tool-names";
import { insertAgentTokenIn } from "./insert-agent-token-in";
import { SCORE_TOKEN_NAME } from "./score-token-name";
import { connectScoreSchema } from "./schemas";

// Connects Score: makes a token and records the address and token. The scopes written are a snapshot for display only:
// the Score token follows the switches at every request (auth/effective-scopes.ts). The clear
// token is returned once so it can be given to Score. Connecting twice is refused; disconnect first.
export async function connectScore(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(connectScoreSchema, input);
  const userId = assertMcpPerson(ctx);
  await requirePermission(ctx, "mcp", "update");
  const scoped = getScopedDb(ctx);
  const scopes = await enabledToolNames(ctx);
  if (scopes.length === 0) throw new ValidationError("Switch on at least one tool before connecting Score.");
  const built = buildAgentToken();
  const connectedAt = new Date();
  // One transaction: a per-workspace lock serialises double submits, the existing connection is read under it, and
  // the token and the connection are written together, so a failure never leaves a live token behind.
  const token = await scoped.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"score-connect:" + ctx.workspaceId}))`;
    const existing = await tx.scoreConnection.findFirst({ where: {}, select: { id: true, status: true } });
    if (existing?.status === "CONNECTED") throw new ConflictError("Score is already connected. Disconnect it first.");
    const token = await insertAgentTokenIn(tx, ctx, {
      name: SCORE_TOKEN_NAME,
      scopes,
      expiresAt: null,
      createdById: userId,
      built,
      auditSummary: "Connected Score",
    });
    if (existing) {
      await tx.scoreConnection.update({
        where: { id: existing.id },
        data: { baseUrl: data.baseUrl, status: "CONNECTED", tokenId: token.id, connectedAt },
      });
    } else {
      await tx.scoreConnection.create({
        data: { workspaceId: ctx.workspaceId, baseUrl: data.baseUrl, status: "CONNECTED", tokenId: token.id, connectedAt },
      });
    }
    await writeAudit(tx, ctx, {
      action: "SCORE_CONNECTED",
      resource: "mcp",
      resourceId: token.id,
      summary: "Connected Score",
      after: { baseUrl: data.baseUrl, scopes },
    });
    return token;
  });
  return { baseUrl: data.baseUrl, token: built.token, tokenPrefix: token.tokenPrefix, scopes };
}
