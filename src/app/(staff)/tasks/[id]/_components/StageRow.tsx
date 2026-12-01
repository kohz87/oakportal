import { Pill, type PillTone } from "@/components/ui";
import type { TaskDetailStage } from "../_lib/task-detail-types";

export interface StageRowProps {
  stage: TaskDetailStage;
  /** Where the stage sits in the list, counted from 0; shown from 1. */
  index: number;
  isCurrent: boolean;
  ownerName: string;
  /** The task's status: the current stage carries it (mockup st(t.status)). */
  taskStatus: { label: string; tone: PillTone };
}

// One stage in the stage list (mockup: "n. Stage", then "Current stage · owner Name" or Not started; a finished stage shows Done in its pill only).
export function StageRow({ stage, index, isCurrent, ownerName, taskStatus }: StageRowProps) {
  const done = stage.status === "COMPLETED" || stage.status === "SKIPPED";
  const doneLabel = stage.status === "SKIPPED" ? "Skipped" : "Done";
  // A finished stage says Done once, in its pill; the line under the name is only for a stage that is not finished.
  const sub = done ? null : isCurrent ? "Current stage · owner " + ownerName : "Not started";
  return (
    <div className="li">
      <span className="a">
        <b>
          {index + 1}. {stage.name}
        </b>
        {sub ? <span>{sub}</span> : null}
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
