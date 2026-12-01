import { db } from "@/lib/db/client";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { createTask } from "@/server/tasks/create-task";
import type { StageWorkspace } from "./stage-workspace-type";

// Publishes a pipeline of the given stage (plus a manual "Review" after it) and starts a task on it. The first stage is current.
export async function startStageTask(
  env: StageWorkspace,
  stage: { name: string; actionType: string; actionConfig?: Record<string, unknown> },
  task: { companyId?: string | null; dueDate?: string } = {},
) {
  const pipeline = (await createPipeline(env.ctx, { name: "Pipeline " + stage.actionType + " " + Math.random().toString(36).slice(2, 7) })) as { draftVersionId: string };
  await addPipelineStage(env.ctx, { versionId: pipeline.draftVersionId, stage });
  await addPipelineStage(env.ctx, { versionId: pipeline.draftVersionId, stage: { name: "Review", actionType: "MANUAL" } });
  const published = (await publishPipelineVersion(env.ctx, { versionId: pipeline.draftVersionId })) as { id: string };
  const created = (await createTask(env.ctx, {
    title: stage.name + " for Kopi Lane",
    pipelineVersionId: published.id,
    companyId: task.companyId === undefined ? env.company.id : task.companyId,
    internal: task.companyId === null,
    ...(task.dueDate ? { dueDate: task.dueDate } : {}),
  })) as { id: string };
  const stages = await db.taskStage.findMany({ where: { taskId: created.id }, orderBy: { position: "asc" } });
  return { taskId: created.id, stageId: stages[0]!.id, nextStageId: stages[1]!.id, versionId: published.id };
}
