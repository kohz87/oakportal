"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { connectScore } from "@/server/mcp/connect-score";
import { mcpActionError } from "../_lib/mcp-action-error";
import type { McpActionState } from "../_lib/mcp-action-state";

// Connects Score. The token comes back once, in `revealed`, so it can be given to Score.
export async function connectScoreAction(_previous: McpActionState, formData: FormData): Promise<McpActionState> {
  try {
    const ctx = await requireCtx();
    const connected = await connectScore(ctx, { baseUrl: String(formData.get("baseUrl") ?? "") });
    revalidatePath("/setup/mcp");
    return { ok: true, message: "Score connected", revealed: { label: "Score", token: connected.token } };
  } catch (err) {
    return mcpActionError(err);
  }
}
