import { Pill } from "@/components/ui";
import { stageTypeLabel } from "../../../pipelines/_lib/stage-type-labels";
import { stageStatusView } from "../../_lib/stage-status-view";
import type { TaskDetailStage } from "../_lib/task-detail-types";

export interface StageRowProps {
  stage: TaskDetailStage;
}

// One stage in the stage list: its place, type, checklist progress and status.
export function StageRow({ stage }: StageRowProps) {
  const view = stageStatusView(stage.status);
  const parts: string[] = [stageTypeLabel(stage.actionType)];
  if (stage.checklistItems.length > 0) {
    const ticked = stage.checklistItems.filter((item) => item.isCompleted).length;
    parts.push(ticked + " of " + stage.checklistItems.length + " ticked");
  }
  if (stage.outcome) parts.push("Outcome recorded");
  if (stage.skipReason) parts.push(stage.skipReason);
  return (
    <div className="li">
      <span className="a">
        <b>
          {stage.position}. {stage.name}
        </b>
        <span>{parts.join(" · ")}</span>
      </span>
      <Pill tone={view.tone}>{view.label}</Pill>
    </div>
  );
}
