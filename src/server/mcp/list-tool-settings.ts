import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { MCP_TOOL_CATALOGUE } from "@/lib/mcp/tool-catalogue";
import { resolveToolStates } from "@/lib/mcp/resolve-tool-states";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readToolOverrides } from "./read-tool-overrides";

// Every catalogue tool with its on/off state for the caller's workspace.
export async function listToolSettings(ctx: Ctx) {
  await requirePermission(ctx, "mcp", "read");
  const overrides = await readToolOverrides(getScopedDb(ctx));
  return resolveToolStates(MCP_TOOL_CATALOGUE, overrides);
}
