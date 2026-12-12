import type { ListedPipeline } from "./build-pipeline-choices";

const ONBOARDING_NAME = "Client Onboarding";

// The pipeline version Create task starts on: the oldest live "Client Onboarding" (picked by id, so same-named copies are told apart),
// otherwise the first live pipeline. Returns "" when no pipeline has a live version. The input is not changed.
export function pickDefaultPipelineId(pipelines: readonly ListedPipeline[]): string {
  let onboarding: ListedPipeline | null = null;
  let first: ListedPipeline | null = null;
  for (const pipeline of pipelines) {
    if (pipeline.liveVersion === null) continue;
    first ??= pipeline;
    if (pipeline.name === ONBOARDING_NAME && (onboarding === null || pipeline.createdAt.getTime() < onboarding.createdAt.getTime())) {
      onboarding = pipeline;
    }
  }
  return (onboarding ?? first)?.liveVersion?.id ?? "";
}
