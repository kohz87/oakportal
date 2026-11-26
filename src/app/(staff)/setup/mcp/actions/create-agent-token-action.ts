"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createAgentToken } from "@/server/mcp/create-agent-token";
import { mcpActionError } from "../_lib/mcp-action-error";
import type { McpActionState } from "../_lib/mcp-action-state";

// Makes an agent token from the form. The clear token comes back once, in `revealed`, and is never stored.
export async function createAgentTokenAction(_previous: McpActionState, formData: FormData): Promise<McpActionState> {
  try {
    const ctx = await requireCtx();
    const expiry = String(formData.get("expiresInDays") ?? "90");
    const created = await createAgentToken(ctx, {
      name: String(formData.get("name") ?? ""),
      scopes: formData.getAll("scope").map(String),
      expiresInDays: expiry === "none" ? null : Number(expiry),
    });
    revalidatePath("/setup/mcp");
    return { ok: true, message: "Agent token made", revealed: { label: created.name, token: created.token } };
  } catch (err) {
    return mcpActionError(err);
  }
}
