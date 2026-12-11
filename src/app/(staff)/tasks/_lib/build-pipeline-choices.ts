import { formatDate, formatDateTime } from "@/lib/time/format";
import type { listPipelines } from "@/server/pipelines/list-pipelines";
import type { PipelineChoice } from "./pipeline-choice";

export type ListedPipeline = Awaited<ReturnType<typeof listPipelines>>[number];

// Builds the Create task choices from the live pipelines, in their order. A pipeline with no live version is left out. Same-named
// pipelines (the Pipelines page lists them the same way) get their created date, so they can be told apart; when two of them were
// created on the same day, the time is shown too.
export function buildPipelineChoices(pipelines: readonly ListedPipeline[], stagesByVersion: ReadonlyMap<string, readonly { name: string; actionType: string }[]>): PipelineChoice[] {
  const choices: PipelineChoice[] = [];
  for (const pipeline of pipelines) {
    const live = pipeline.liveVersion;
    if (live === null) continue;
    let label = pipeline.name + " · version " + live.version;
    const sameName = pipelines.filter((other) => other.name === pipeline.name);
    if (sameName.length > 1) {
      const day = formatDate(pipeline.createdAt);
      const sameDay = sameName.some((other) => other !== pipeline && formatDate(other.createdAt) === day);
      label += " · created " + (sameDay ? formatDateTime(pipeline.createdAt) : day);
    }
    const stages = (stagesByVersion.get(live.id) ?? []).map(({ name, actionType }) => ({ name, actionType }));
    choices.push({ value: live.id, label, stages });
  }
  return choices;
}
