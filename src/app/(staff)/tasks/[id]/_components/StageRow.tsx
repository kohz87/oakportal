import { Pill, type PillTone } from "@/components/ui";
import type { TaskDetailStage } from "../_lib/task-detail-types";

export interface StageRowProps {
  stage: TaskDetailStage;
  isCurrent: boolean;
  ownerName: string;
  /** The task's status: the current stage carries it (mockup st(t.status)). */
  taskStatus: { label: string; tone: PillTone };
}

// One stage in the stage list (mockup: "n. Stage", then Done, "Current stage · owner Name" or Not started).
export function StageRow({ stage, isCurrent, ownerName, taskStatus }: StageRowProps) {
  const done = stage.status === "COMPLETED" || stage.status === "SKIPPED";
  const doneLabel = stage.status === "SKIPPED" ? "Skipped" : "Done";
  const sub = done ? doneLabel : isCurrent ? "Current stage · owner " + ownerName : "Not started";
  return (
    <div className="li">
      <span className="a">
        <b>
          {stage.position}. {stage.name}
        </b>
        <span>{sub}</span>
      </span>
      {done ? (
        <Pill tone={stage.status === "SKIPPED" ? "grey" : "green"}>{doneLabel}</Pill>
      ) : isCurrent ? (
        <Pill tone={taskStatus.tone}>{taskStatus.label}</Pill>
      ) : (
        <Pill tone="grey">Next</Pill>
      )}
    </div>
  );
}
