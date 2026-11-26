import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getTask } from "@/server/tasks/get-task";
import { writeReportNote } from "../report/write-report-note";
import { defineMcpTool } from "../define-mcp-tool";

export const addTaskCommentTool = defineMcpTool({
  name: "add_task_comment",
  inputShape: {
    taskId: z.string().trim().min(1).max(64),
    comment: z.string().trim().min(1).max(2000),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "tasks", "update");
    await getTask(ctx, { taskId: args.taskId });
    await writeReportNote(ctx, { action: "TASK_COMMENT_VIA_SCORE", resource: "tasks", resourceId: args.taskId, text: args.comment });
    return { commented: true, taskId: args.taskId };
  },
});
