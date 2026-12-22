import type { Ctx } from "@/lib/ctx/types";
import { CLIENT_ACT_TOOL_NAMES } from "@/lib/mcp/act-tool-names";
import { enabledToolNames } from "./enabled-tool-names";

// The switched-on tools that let an agent contact a client with no approval, by the same rule MCP itself uses. Internal: callers check their
// own permission first.
export async function clientActToolsOn(ctx: Ctx): Promise<string[]> {
  const enabled = await enabledToolNames(ctx);
  return CLIENT_ACT_TOOL_NAMES.filter((name) => enabled.includes(name));
}
