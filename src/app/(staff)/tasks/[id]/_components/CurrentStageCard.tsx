import { Card, Pill, type SelectOption } from "@/components/ui";
import { stageTypeLabel } from "../../../pipelines/_lib/stage-type-labels";
import { stageStatusView } from "../../_lib/stage-status-view";
import type { TaskDetailStage } from "../_lib/task-detail-types";
import { outcomeForActionType } from "../_lib/outcome-for-action-type";
import type { EnvelopeTypedReason } from "../_lib/load-envelope-stage-choices";
import { untickedLabels } from "../_lib/unticked-labels";
import { ChecklistTick } from "./ChecklistTick";
import { CompleteStageForm } from "./CompleteStageForm";
import { StageActionPanel } from "./StageActionPanel";

export interface CurrentStageCardProps {
  stage: TaskDetailStage;
  companies: SelectOption[] | null;
  /** The task company's generated documents (Generate Document stage). */
  documents?: SelectOption[] | null;
  /** The task company's e-signing envelopes (E-signing stage). */
  envelopes?: SelectOption[] | null;
  /** Why the envelope is typed, when envelopes is null. */
  envelopeTypedReason?: EnvelopeTypedReason | null;
  /** Where to start an envelope for the task company, shown while the picker is empty. */
  envelopeStartHref?: string;
  /** Where to generate one, shown when the company has no documents and the person may generate. */
  generateHref?: string;
  scoreOn?: boolean;
  approvalMode?: "APPROVER" | "MANAGER" | "NONE";
  taskHasDueDate?: boolean;
  /** Finishing this stage finishes the task (see isLastRequiredStage). */
  isLast?: boolean;
  /** The task is paused: the checklist stays visible, but stage actions are hidden until it is resumed. */
  paused?: boolean;
}

// The stage the task is on now: its checklist and the form that completes it (hidden while the task is paused).
export function CurrentStageCard({ stage, companies, documents = null, envelopes = null, envelopeTypedReason = null, envelopeStartHref, generateHref, scoreOn = false, approvalMode = "NONE", taskHasDueDate = true, isLast = false, paused = false }: CurrentStageCardProps) {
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
          <ChecklistTick key={item.id} id={item.id} label={item.label} done={item.isCompleted} disabled={paused} />
        ))}
      </div>
      {paused ? (
        <p className="foot-note">This task is paused. Resume it to complete this stage.</p>
      ) : (
        <StageActionPanel stage={stage} scoreOn={scoreOn} approvalMode={approvalMode} taskHasDueDate={taskHasDueDate} />
      )}
      {paused || stage.actionType === "APPROVAL" ? null : <CompleteStageForm key={stage.id} stageId={stage.id} outcome={outcome} companies={companies} documents={documents} envelopes={envelopes} envelopeTypedReason={envelopeTypedReason} envelopeStartHref={envelopeStartHref} generateHref={generateHref} unticked={untickedLabels(stage.checklistItems)} isLast={isLast} />}
    </Card>
  );
}
