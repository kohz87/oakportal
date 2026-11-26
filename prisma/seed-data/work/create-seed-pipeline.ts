import type { Ctx } from "../../../src/lib/ctx/types";
import { addPipelineStage } from "../../../src/server/pipelines/add-pipeline-stage";
import { createPipeline } from "../../../src/server/pipelines/create-pipeline";
import { createPipelineDraft } from "../../../src/server/pipelines/create-pipeline-draft";
import { publishPipelineVersion } from "../../../src/server/pipelines/publish-pipeline-version";
import type { PipelineSeed } from "./pipeline-seed-data";

// Creates a pipeline through the pipeline services: stages on the draft, publish, and a second published
// version when the mockup shows one (the second draft copies the first version's stages).
export async function createSeedPipeline(ctx: Ctx, seed: PipelineSeed): Promise<void> {
  // Person and system ctxs get the created row back; only an agent ctx gets a proposal instead.
  const created = (await createPipeline(ctx, { name: seed.name, description: seed.description })) as { id: string; draftVersionId: string };
  for (const stage of seed.stages) {
    await addPipelineStage(ctx, {
      versionId: created.draftVersionId,
      stage: {
        name: stage.name,
        actionType: stage.actionType,
        actionConfig: stage.checklist ? { checklistItems: stage.checklist.map((label) => ({ label })) } : undefined,
      },
    });
  }
  await publishPipelineVersion(ctx, { versionId: created.draftVersionId });
  if (seed.publishTwice) {
    const draft = (await createPipelineDraft(ctx, { pipelineId: created.id })) as { id: string };
    await publishPipelineVersion(ctx, { versionId: draft.id });
  }
}
