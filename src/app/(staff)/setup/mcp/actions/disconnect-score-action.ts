"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { disconnectScore } from "@/server/mcp/disconnect-score";
import { mcpActionError } from "../_lib/mcp-action-error";
import type { McpActionState } from "../_lib/mcp-action-state";

// Disconnects Score and revokes the token it was using.
export async function disconnectScoreAction(): Promise<McpActionState> {
  try {
    const ctx = await requireCtx();
    await disconnectScore(ctx);
    revalidatePath("/setup/mcp");
    return { ok: true, message: "Score disconnected" };
  } catch (err) {
    return mcpActionError(err);
  }
}
