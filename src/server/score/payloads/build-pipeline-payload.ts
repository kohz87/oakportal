import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { TriggerPayload } from "@/lib/score/build-trigger-body";
import { readStageSetting } from "@/server/pipelines/read-stage-setting";
import { getTask } from "@/server/tasks/get-task";
import { pickCurrentStage } from "@/server/tasks/pick-current-stage";
import { appLink } from "../app-link";

// A task in its pipeline: every step in order with its status. When the task is on an Agent step that has instructions, the
// first detail line carries them ("What Score should do").
export async function buildPipelinePayload(ctx: Ctx, taskId: string): Promise<TriggerPayload> {
  const view = await getTask(ctx, { taskId });
  const pipelineName = view.task.pipeline?.name ?? "Pipeline";
  const current = pickCurrentStage(view.stages);
  const row = current?.actionType === "AGENT_STEP" ? await getScopedDb(ctx).taskStage.findFirst({ where: { id: current.id }, select: { actionConfig: true } }) : null;
  const instruction = row ? readStageSetting(row.actionConfig, "instruction") : null;
  return {
    ref: view.task.company?.name ?? view.task.title,
    // Score maps ref to recordId for this kind (its report-back needs the id), so the title carries the name.
    title: (view.task.company?.name ? view.task.company.name + " · " : "") + pipelineName + ": " + view.task.title,
    recordId: taskId,
    link: appLink("/tasks/" + taskId),
    details: [
      ...(instruction ? ["What Score should do (" + (current?.name ?? "this step") + "): " + instruction] : []),
      ...view.stages.map((stage) => String(stage.position + 1) + ". " + stage.name + " · " + stage.status),
    ],
  };
}
