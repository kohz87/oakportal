import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { MCP_TOOL_CATALOGUE } from "@/lib/mcp/tool-catalogue";
import { resolveToolStates } from "@/lib/mcp/resolve-tool-states";
import { readToolOverrides } from "./read-tool-overrides";

// The names of the tools that are switched on. Internal: callers check their own permission first.
export async function enabledToolNames(ctx: Ctx): Promise<string[]> {
  const overrides = await readToolOverrides(getScopedDb(ctx));
  return resolveToolStates(MCP_TOOL_CATALOGUE, overrides)
    .filter((tool) => tool.enabled)
    .map((tool) => tool.name);
}
