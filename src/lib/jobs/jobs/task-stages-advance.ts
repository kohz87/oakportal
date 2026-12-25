import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { listActiveWorkspaceIds } from "@/lib/workspace/list-active-workspace-ids";
import { advanceTaskStages } from "@/server/tasks/stages/advance-task-stages";
import type { JobContext } from "../types";
import { workspaceJobResult } from "../workspace-job-result";

// Completes the Wait until a date stages whose day has come and the Form and Document request stages that were answered,
// one workspace at a time. Idempotent: a completed stage is not touched again. One workspace failing does not stop the rest.
export async function taskStagesAdvanceJob(jobCtx: JobContext): Promise<string> {
  const now = new Date();
  const workspaceIds = await listActiveWorkspaceIds();
  let waited = 0;
  let answered = 0;
  let failed = 0;
  for (const workspaceId of workspaceIds) {
    try {
      const result = await advanceTaskStages(makeSystemCtx(workspaceId, "Task stages advance", ["tasks:read"]), now);
      waited += result.waited;
      answered += result.answered;
    } catch (err) {
      failed++;
      jobCtx.log.warn("task stage advance failed for workspace", { workspaceId, error: err instanceof Error ? err.message : String(err) });
    }
  }
  jobCtx.log.info("task stages advanced", { waited, answered, workspaces: workspaceIds.length });
  return workspaceJobResult("Completed " + waited + " date waits and " + answered + " answered requests across " + workspaceIds.length + " workspaces", workspaceIds.length - failed, failed);
}
