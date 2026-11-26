"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { saveScoreTrigger } from "@/server/score/save-score-trigger";
import { mcpActionError } from "../_lib/mcp-action-error";
import type { McpActionState } from "../_lib/mcp-action-state";

// Saves one Score trigger (address, secret, switched on or off). The secret is never sent back to the page.
export async function saveScoreTriggerAction(_previous: McpActionState, formData: FormData): Promise<McpActionState> {
  try {
    const ctx = await requireCtx();
    await saveScoreTrigger(ctx, {
      kind: String(formData.get("kind") ?? ""),
      triggerUrl: String(formData.get("triggerUrl") ?? ""),
      secret: String(formData.get("secret") ?? ""),
      enabled: formData.get("enabled") === "on",
    });
    revalidatePath("/setup/mcp");
    return { ok: true, message: "Trigger saved" };
  } catch (err) {
    return mcpActionError(err);
  }
}
