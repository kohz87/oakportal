import { Pill } from "@/components/ui";
import { stageStatusView } from "../../_lib/stage-status-view";
import type { TaskDetailStage } from "../_lib/task-detail-types";

export interface StageRowProps {
  stage: TaskDetailStage;
  isCurrent: boolean;
  ownerName: string;
}

// One stage in the stage list (mockup: "n. Stage", then Done, Current stage and owner, or Not started).
export function StageRow({ stage, isCurrent, ownerName }: StageRowProps) {
  const view = stageStatusView(stage.status);
  const done = stage.status === "COMPLETED" || stage.status === "SKIPPED";
  const sub = done ? (stage.status === "SKIPPED" ? "Skipped" : "Done") : isCurrent ? "Current stage · " + ownerName : "Not started";
  return (
    <div className="li">
      <span className="a">
        <b>
          {stage.position}. {stage.name}
        </b>
        <span>{sub}</span>
      </span>
      {done ? (
        <Pill tone={view.tone}>{stage.status === "SKIPPED" ? "Skipped" : "Done"}</Pill>
      ) : isCurrent ? (
        <Pill tone={view.tone}>{view.label}</Pill>
      ) : (
        <Pill tone="grey">Next</Pill>
      )}
    </div>
  );
}
