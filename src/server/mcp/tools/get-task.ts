import { z } from "zod";
import { getTask } from "@/server/tasks/get-task";
import { defineMcpTool } from "../define-mcp-tool";

export const getTaskTool = defineMcpTool({
  name: "get_task",
  inputShape: { taskId: z.string().trim().min(1).max(64) },
  run: (ctx, args) => getTask(ctx, args),
});
