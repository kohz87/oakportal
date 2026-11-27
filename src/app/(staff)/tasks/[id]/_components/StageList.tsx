import { EmptyState } from "@/components/ui";
import type { TaskDetailStage } from "../_lib/task-detail-types";
import { StageRow } from "./StageRow";

export interface StageListProps {
  stages: TaskDetailStage[];
  currentId: string | null;
  ownerName: string;
}

// Every stage of the task in order.
export function StageList({ stages, currentId, ownerName }: StageListProps) {
  if (stages.length === 0) {
    return <EmptyState title="No stages" description="This task has no stages." />;
  }
  return (
    <div className="list">
      {stages.map((stage) => (
        <StageRow key={stage.id} stage={stage} isCurrent={stage.id === currentId} ownerName={ownerName} />
      ))}
    </div>
  );
}
