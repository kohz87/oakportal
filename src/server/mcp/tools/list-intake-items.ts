import { z } from "zod";
import { INTAKE_KINDS } from "@/server/intake/intake-kind";
import { listIntakeItemsForAgents } from "@/server/intake/list-intake-items-for-agents";
import { defineMcpTool } from "../define-mcp-tool";

const DEFAULT_LIMIT = 200;

export const listIntakeItemsTool = defineMcpTool({
  name: "list_intake_items",
  inputShape: { kind: z.enum(INTAKE_KINDS).optional(), page: z.number().int().min(1).optional(), limit: z.number().int().min(1).max(200).optional() },
  // One page of at most 200 (the default), so a big inbox is not one huge answer; the result carries the true total.
  run: (ctx, args) => listIntakeItemsForAgents(ctx, { ...args, limit: args.limit ?? DEFAULT_LIMIT }),
});
