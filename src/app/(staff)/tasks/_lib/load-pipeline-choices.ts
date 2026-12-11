import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { listLiveStages } from "@/server/pipelines/list-live-stages";
import { listPipelines } from "@/server/pipelines/list-pipelines";
import { buildPipelineChoices } from "./build-pipeline-choices";
import type { PipelineChoices } from "./pipeline-choice";
import { pickDefaultPipelineId } from "./pick-default-pipeline-id";

// Loads the Create task pipeline choices for both entry points. A person without permission to read pipelines gets none.
export async function loadPipelineChoices(ctx: Ctx): Promise<PipelineChoices> {
  try {
    const pipelines = await listPipelines(ctx, {});
    const liveIds = pipelines.flatMap((pipeline) => (pipeline.liveVersion ? [pipeline.liveVersion.id] : []));
    const stages = await listLiveStages(ctx, liveIds);
    return { choices: buildPipelineChoices(pipelines, stages), defaultId: pickDefaultPipelineId(pipelines) };
  } catch (err) {
    if (err instanceof PermissionError) return { choices: [], defaultId: "" };
    throw err;
  }
}
