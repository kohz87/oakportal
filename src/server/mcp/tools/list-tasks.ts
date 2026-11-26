import { z } from "zod";
import { listTasks } from "@/server/tasks/list-tasks";
import { defineMcpTool } from "../define-mcp-tool";

export const listTasksTool = defineMcpTool({
  name: "list_tasks",
  inputShape: {
    status: z.enum(["NOT_STARTED", "IN_PROGRESS", "PAUSED", "COMPLETED", "CANCELLED"]).optional(),
    companyId: z.string().trim().min(1).max(64).optional(),
    search: z.string().trim().max(200).optional(),
    limit: z.number().int().min(1).max(100).optional(),
  },
  run: (ctx, args) => listTasks(ctx, args),
});
