"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { revokeAgentToken } from "@/server/mcp/revoke-agent-token";
import { mcpActionError } from "../_lib/mcp-action-error";
import type { McpActionState } from "../_lib/mcp-action-state";

export async function revokeAgentTokenAction(tokenId: string): Promise<McpActionState> {
  try {
    const ctx = await requireCtx();
    await revokeAgentToken(ctx, { tokenId });
    revalidatePath("/setup/mcp");
    return { ok: true, message: "Token revoked" };
  } catch (err) {
    return mcpActionError(err);
  }
}
