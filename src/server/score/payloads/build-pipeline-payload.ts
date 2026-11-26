import type { Ctx } from "@/lib/ctx/types";
import type { TriggerPayload } from "@/lib/score/build-trigger-body";
import { getTask } from "@/server/tasks/get-task";
import { appLink } from "../app-link";

// A task in its pipeline: every step in order with its status.
export async function buildPipelinePayload(ctx: Ctx, taskId: string): Promise<TriggerPayload> {
  const view = await getTask(ctx, { taskId });
  const pipelineName = view.task.pipeline?.name ?? "Pipeline";
  return {
    ref: view.task.company?.name ?? view.task.title,
    // Score maps ref to recordId for this kind (its report-back needs the id), so the title carries the name.
    title: (view.task.company?.name ? view.task.company.name + " · " : "") + pipelineName + ": " + view.task.title,
    recordId: taskId,
    link: appLink("/tasks/" + taskId),
    details: view.stages.map((stage) => String(stage.position + 1) + ". " + stage.name + " · " + stage.status),
  };
}
