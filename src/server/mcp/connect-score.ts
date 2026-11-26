import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import { ConflictError, ValidationError } from "@/lib/errors";
import { buildAgentToken } from "@/lib/mcp/token/build-agent-token";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertMcpPerson } from "./assert-mcp-person";
import { enabledToolNames } from "./enabled-tool-names";
import { insertAgentToken } from "./insert-agent-token";
import { SCORE_TOKEN_NAME } from "./score-token-name";
import { connectScoreSchema } from "./schemas";

// Connects Score: makes a token scoped to every switched-on tool, and records the address and token. The clear
// token is returned once so it can be given to Score. Connecting twice is refused; disconnect first.
export async function connectScore(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(connectScoreSchema, input);
  const userId = assertMcpPerson(ctx);
  await requirePermission(ctx, "mcp", "update");
  const scoped = getScopedDb(ctx);
  const existing = await scoped.scoreConnection.findFirst({ where: {}, select: { id: true, status: true } });
  if (existing?.status === "CONNECTED") throw new ConflictError("Score is already connected. Disconnect it first.");
  const scopes = await enabledToolNames(ctx);
  if (scopes.length === 0) throw new ValidationError("Switch on at least one tool before connecting Score.");
  const built = buildAgentToken();
  const token = await insertAgentToken(ctx, {
    name: SCORE_TOKEN_NAME,
    scopes,
    expiresAt: null,
    createdById: userId,
    built,
    auditSummary: "Connected Score",
  });
  const connectedAt = new Date();
  await scoped.$transaction(async (tx) => {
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
  });
  return { baseUrl: data.baseUrl, token: built.token, tokenPrefix: token.tokenPrefix, scopes };
}
