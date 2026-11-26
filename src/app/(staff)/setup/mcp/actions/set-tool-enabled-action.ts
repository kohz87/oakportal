"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setToolEnabled } from "@/server/mcp/set-tool-enabled";
import { mcpActionError } from "../_lib/mcp-action-error";
import type { McpActionState } from "../_lib/mcp-action-state";

// Switches one MCP tool on or off for the workspace.
export async function setToolEnabledAction(toolName: string, enabled: boolean): Promise<McpActionState> {
  try {
    const ctx = await requireCtx();
    await setToolEnabled(ctx, { toolName, enabled });
    revalidatePath("/setup/mcp");
    return { ok: true };
  } catch (err) {
    return mcpActionError(err);
  }
}
