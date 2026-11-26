import type { Ctx } from "@/lib/ctx/types";
import { ctxForMembership } from "@/lib/auth/ctx-for-membership";
import { hashAgentToken } from "@/lib/mcp/token/hash-agent-token";
import { tokenStatus } from "@/lib/mcp/token/token-status";
import type { AgentAuthResult } from "./agent-auth-result";
import { agentRefusal } from "./agent-refusal";
import { parseBearerToken } from "./parse-bearer-token";
import { resolveAgentToken } from "./resolve-agent-token";
import { touchLastUsed } from "./touch-last-used";


// Checks the bearer token: it must exist, be active, and its creator must still hold an ACTIVE membership in the workspace.
// The returned ctx acts as the agent (actor agent, channel mcp) with the creator's role, so permissions match the creator's.
export async function authenticateAgent(
  authorization: string | null,
  socketIp: string | null,
  now: Date = new Date(),
): Promise<AgentAuthResult> {
  const token = parseBearerToken(authorization);
  if (!token) return agentRefusal(401, "Send the agent token as Authorization: Bearer <token>.");
  const row = await resolveAgentToken(hashAgentToken(token));
  if (!row) return agentRefusal(401, "The agent token is not recognised.");
  if (tokenStatus(row, now) !== "ACTIVE") return agentRefusal(401, "The agent token is revoked or expired.");
  if (row.creatorStatus !== "ACTIVE") return agentRefusal(403, "The person who made this token no longer has access to this workspace.");
  const creator = await ctxForMembership(row.createdById, row.workspaceId);
  if (!creator) return agentRefusal(403, "The person who made this token no longer has access to this workspace.");
  const ctx: Ctx = {
    userId: creator.userId,
    workspaceId: row.workspaceId,
    roleId: creator.roleId,
    actor: "agent",
    channel: "mcp",
    actorName: row.name + " (agent)",
    ip: socketIp ?? undefined,
  };
  await touchLastUsed(ctx, row.id, now);
  return { ok: true, ctx, tokenId: row.id, tokenName: row.name, scopes: row.scopes };
}
