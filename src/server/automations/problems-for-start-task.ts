import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { latestPublishedVersionId } from "./actions/tasks/latest-published-version";
import { startTaskConfigSchema } from "./actions/tasks/start-task-config-schema";
import { taskTitleProblem } from "./actions/tasks/task-title-problem";

// Why a "Start a task" step cannot be turned on yet, in plain words (none when it can). Refused: no pipeline, a pipeline with no published
// version (a task cannot start from an unpublished one), and a title template with a name it does not know.
export async function problemsForStartTask(ctx: Ctx, config: unknown): Promise<string[]> {
  const parsed = startTaskConfigSchema.safeParse(config ?? {});
  if (!parsed.success) return ["The task step is not complete. Check its pipeline and the days until due, then save it again."];
  const problems: string[] = [];
  const pipeline = await getScopedDb(ctx).taskPipeline.findFirst({ where: { id: parsed.data.pipelineId, deletedAt: null }, select: { name: true } });
  if (!pipeline) problems.push("The pipeline for the task step is not available. Choose another.");
  else if (!(await latestPublishedVersionId(ctx, parsed.data.pipelineId))) {
    problems.push("The pipeline " + pipeline.name + " has no published version, so no task can start from it. Publish it, or choose another.");
  }
  const titleProblem = taskTitleProblem(parsed.data.titleTemplate);
  if (titleProblem) problems.push(titleProblem);
  return problems;
}
