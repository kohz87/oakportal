import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { recordAgentStageReport } from "@/server/tasks/stages/record-agent-stage-report";
import { getTask } from "@/server/tasks/get-task";
import { writeReportNote } from "../report/write-report-note";
import { defineMcpTool } from "../define-mcp-tool";

export const postTaskReportTool = defineMcpTool({
  name: "post_task_report",
  inputShape: {
    taskId: z.string().trim().min(1).max(64),
    outcome: z.enum(["PROGRESS", "BLOCKED", "READY_FOR_REVIEW", "DONE"]),
    summary: z.string().trim().min(1).max(2000),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "tasks", "update");
    await getTask(ctx, { taskId: args.taskId });
    const text = args.outcome + ": " + args.summary;
    await writeReportNote(ctx, { action: "TASK_REPORT_VIA_SCORE", resource: "tasks", resourceId: args.taskId, text });
    await recordAgentStageReport(ctx, { taskId: args.taskId, outcome: args.outcome, summary: args.summary });
    return { reported: true, taskId: args.taskId, outcome: args.outcome };
  },
});
