"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { SCORE_TRIGGER_LABELS, SCORE_WORK_KINDS } from "@/lib/score/trigger-kinds";
import { shareWorkTrigger } from "@/server/score/share-work-trigger";
import { mcpActionError } from "../_lib/mcp-action-error";
import type { McpActionState } from "../_lib/mcp-action-state";

// Copies one work row's address and secret to the other work rows, on the server. The secret never comes back to the page.
export async function shareWorkTriggerAction(_previous: McpActionState, formData: FormData): Promise<McpActionState> {
  try {
    const ctx = await requireCtx();
    const kind = String(formData.get("kind") ?? "");
    const changed = await shareWorkTrigger(ctx, { kind });
    revalidatePath("/setup/mcp");
    // Say which address was copied: the saved one, whatever the form held.
    const source = (SCORE_WORK_KINDS as readonly string[]).includes(kind) ? SCORE_TRIGGER_LABELS[kind as (typeof SCORE_WORK_KINDS)[number]] : "this";
    return {
      ok: true,
      message:
        changed.length === 0
          ? "The other work rows already match the saved " + source + " address"
          : "Copied the saved " + source + " address and secret to " + String(changed.length) + " work rows and switched them on",
    };
  } catch (err) {
    return mcpActionError(err);
  }
}
