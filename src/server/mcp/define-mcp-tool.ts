import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { findCatalogueTool } from "@/lib/mcp/find-catalogue-tool";
import type { McpToolHandler } from "./mcp-tool-types";

interface McpToolSpec<I extends z.ZodRawShape> {
  name: string;
  inputShape: I;
  run: (ctx: Ctx, args: z.infer<z.ZodObject<I>>) => Promise<unknown>;
}

// Builds a tool. Its title, description, kind and resource come from the catalogue, so the catalogue stays the one list.
// Arguments are checked against the zod shape before run is called.
export function defineMcpTool<I extends z.ZodRawShape>(spec: McpToolSpec<I>): McpToolHandler {
  const meta = findCatalogueTool(spec.name);
  if (!meta) throw new Error("MCP tool " + spec.name + " is not in the catalogue.");
  const schema = z.object(spec.inputShape);
  return {
    ...meta,
    inputShape: spec.inputShape,
    run: (ctx, args) => spec.run(ctx, schema.parse(args)),
  };
}
