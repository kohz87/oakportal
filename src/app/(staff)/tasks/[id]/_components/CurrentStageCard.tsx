import { Card, Pill, type SelectOption } from "@/components/ui";
import { stageTypeLabel } from "../../../pipelines/_lib/stage-type-labels";
import { stageStatusView } from "../../_lib/stage-status-view";
import type { TaskDetailStage } from "../_lib/task-detail-types";
import { outcomeForActionType } from "../_lib/outcome-for-action-type";
import { untickedLabels } from "../_lib/unticked-labels";
import { ChecklistTick } from "./ChecklistTick";
import { CompleteStageForm } from "./CompleteStageForm";
import { StageActionPanel } from "./StageActionPanel";

export interface CurrentStageCardProps {
  stage: TaskDetailStage;
  companies: SelectOption[] | null;
  scoreOn?: boolean;
  approvalMode?: "APPROVER" | "MANAGER" | "NONE";
  taskHasDueDate?: boolean;
  /** Finishing this stage finishes the task (see isLastRequiredStage). */
  isLast?: boolean;
}

// The stage the task is on now: its checklist and the form that completes it.
export function CurrentStageCard({ stage, companies, scoreOn = false, approvalMode = "NONE", taskHasDueDate = true, isLast = false }: CurrentStageCardProps) {
  const view = stageStatusView(stage.status);
  const outcome = outcomeForActionType(stage.actionType);
  return (
    <Card
      title="Current stage"
      subtitle={stage.name + " · " + stageTypeLabel(stage.actionType)}
      actions={<Pill tone={view.tone}>{view.label}</Pill>}
    >
      {stage.description ? <p className="mut">{stage.description}</p> : null}
      <div className="list">
        {stage.checklistItems.map((item) => (
          <ChecklistTick key={item.id} id={item.id} label={item.label} done={item.isCompleted} />
        ))}
      </div>
      <StageActionPanel stage={stage} scoreOn={scoreOn} approvalMode={approvalMode} taskHasDueDate={taskHasDueDate} />
      {stage.actionType === "APPROVAL" ? null : <CompleteStageForm key={stage.id} stageId={stage.id} outcome={outcome} companies={companies} unticked={untickedLabels(stage.checklistItems)} isLast={isLast} />}
    </Card>
  );
}
