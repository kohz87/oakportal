import { EmptyState, type PillTone } from "@/components/ui";
import type { TaskDetailStage } from "../_lib/task-detail-types";
import { StageRow } from "./StageRow";

export interface StageListProps {
  stages: TaskDetailStage[];
  currentId: string | null;
  ownerName: string;
  /** The task's status, shown on the current stage. */
  taskStatus: { label: string; tone: PillTone };
}

// Every stage of the task in order.
export function StageList({ stages, currentId, ownerName, taskStatus }: StageListProps) {
  if (stages.length === 0) {
    return <EmptyState title="This task has no stages" />;
  }
  return (
    <div className="list">
      {stages.map((stage, index) => (
        <StageRow key={stage.id} stage={stage} index={index} isCurrent={stage.id === currentId} ownerName={ownerName} taskStatus={taskStatus} />
      ))}
    </div>
  );
}
