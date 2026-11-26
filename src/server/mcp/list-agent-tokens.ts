import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Every agent token in the workspace, newest first. The hash is never selected.
export async function listAgentTokens(ctx: Ctx) {
  await requirePermission(ctx, "mcp", "read");
  return getScopedDb(ctx).agentToken.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      tokenPrefix: true,
      scopes: true,
      createdAt: true,
      expiresAt: true,
      lastUsedAt: true,
      revokedAt: true,
    },
  });
}
