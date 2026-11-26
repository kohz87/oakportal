import { z } from "zod";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { defineMcpTool } from "../define-mcp-tool";

export const listDeadlinesTool = defineMcpTool({
  name: "list_deadlines",
  inputShape: {
    companyId: z.string().trim().min(1).max(64).optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    overdue: z.boolean().optional(),
    limit: z.number().int().min(1).max(100).optional(),
  },
  run: (ctx, args) => listDeadlines(ctx, args),
});
