import type { PipelineHealthStage } from "@/server/pipelines/pipeline-health-math";
import { barPercent } from "../_lib/bar-percent";

export interface PipelineStageChartProps {
  stages: PipelineHealthStage[];
  overdue: number;
}

// One bar per stage: the average days a task spent there in the last 90 days, against the slowest stage.
export function PipelineStageChart({ stages, overdue }: PipelineStageChartProps) {
  if (stages.length === 0) {
    return <p className="mut">No tasks have reached this pipeline yet.</p>;
  }
  const max = Math.max(0, ...stages.map((stage) => stage.averageDays ?? 0));
  return (
    <div className="list" aria-label="Average days per stage, last 90 days">
      <p className="mut">{overdue} overdue · average days per stage, last 90 days</p>
      {stages.map((stage) => {
        const average = stage.averageDays;
        return (
          <div key={String(stage.position) + stage.name} className="stack">
            <span style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5 }}>
              <b>{stage.name}</b>
              <span className="mut">
                {average === null ? "No completions" : average + " days avg"} · {stage.openTasks} open
              </span>
            </span>
            <div className="bar">
              <span style={{ width: barPercent(average ?? 0, max) + "%" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
