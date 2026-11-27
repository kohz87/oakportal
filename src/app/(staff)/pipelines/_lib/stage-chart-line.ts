import type { PipelineHealthStage } from "@/server/pipelines/pipeline-health-math";

// The text beside a stage name in the chart: "2.1 days avg · limit 2 days", or the open count when no limit is set.
export function stageChartLine(stage: Pick<PipelineHealthStage, "averageDays" | "limitDays" | "openTasks">): string {
  const average = stage.averageDays === null ? "No completions" : String(stage.averageDays) + " days avg";
  if (stage.limitDays !== null) return average + " · limit " + String(stage.limitDays) + " days";
  return average + " · " + String(stage.openTasks) + " open";
}
