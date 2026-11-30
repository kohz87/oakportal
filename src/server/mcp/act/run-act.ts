import type { Ctx } from "@/lib/ctx/types";
import type { McpToolHandler } from "../mcp-tool-types";
import { argsDigest } from "./args-digest";
import { IDEMPOTENCY_KEY } from "./idempotency-key";
import { runWithReceipt } from "./run-with-receipt";

// Runs an act tool with its own ctx (agentAct = the tool's name). A bad idempotency key throws before anything runs.
export async function runAct(ctx: Ctx, tool: McpToolHandler, args: Record<string, unknown>, tokenId: string): Promise<unknown> {
  const actCtx: Ctx = { ...ctx, agentAct: tool.name };
  const key = IDEMPOTENCY_KEY.optional().parse(args.idempotencyKey);
  if (!key) return tool.run(actCtx, args);
  return runWithReceipt(actCtx, { tokenId, tool: tool.name, key }, argsDigest(args), () => tool.run(actCtx, args));
}
