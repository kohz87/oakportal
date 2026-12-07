import type { PipelineHealthStage } from "@/server/pipelines/pipeline-health-math";
import { barPercent } from "../_lib/bar-percent";
import { stageChartLine } from "../_lib/stage-chart-line";

export interface PipelineStageChartProps {
  stages: PipelineHealthStage[];
}

// "Where tasks pile up": one line per stage with the average days a task spent there in the last 90 days and its time
// limit ("n days avg · limit n days"); the bar is the average against 8 days, and both turn red when the average is over
// the limit. A stage with no limit shows the tasks still open there instead.
export function PipelineStageChart({ stages }: PipelineStageChartProps) {
  if (stages.length === 0) {
    return <p className="foot-note">No tasks have reached this pipeline yet.</p>;
  }
  return (
    <div className="list" role="group" aria-label="Average days per stage, last 90 days">
      {stages.map((stage) => {
        const average = stage.averageDays;
        const over = stage.overLimit ? " over" : "";
        return (
          <div key={String(stage.position) + stage.name} className="stage-chart-row">
            <span className="stage-line">
              <b>{stage.name}</b>
              <span className={"stage-days" + over}>{stageChartLine(stage)}</span>
            </span>
            <div className="bar" role="img" aria-label={stage.name + ": " + (average === null ? "no completions" : String(average) + " days average") + (stage.overLimit ? ", over the limit" : "")}>
              <span className={"stage-bar" + over} style={{ width: barPercent(average ?? 0, Math.max(8, stage.limitDays ?? 0)) + "%" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
