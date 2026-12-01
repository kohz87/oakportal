import { FormActionButton } from "../../../_shared/FormActionButton";
import { createStageServiceAction } from "../../actions/create-stage-service-action";
import { confirmAgentStageReportAction } from "../../actions/confirm-agent-stage-report-action";
import { handStageToScoreAction } from "../../actions/hand-stage-to-score-action";
import { sendStageFormAction } from "../../actions/send-stage-form-action";
import { sendStageRequestAction } from "../../actions/send-stage-request-action";
import type { TaskDetailStage } from "../_lib/task-detail-types";
import { stageRunStatusText } from "../_lib/stage-run-status-text";
import { ApprovalForm } from "./ApprovalForm";

export interface StageActionPanelProps {
  stage: TaskDetailStage;
  // Whether the Score trigger for pipeline steps is switched on (and this person may use it).
  scoreOn: boolean;
  // What this person may do on an Approval stage: decide as the approver, decide as manager, or nothing.
  approvalMode?: "APPROVER" | "MANAGER" | "NONE";
  taskHasDueDate?: boolean;
}

// What a stage of the request, approval, service and agent types offers: the note on its progress and its one action.
export function StageActionPanel({ stage, scoreOn, approvalMode = "NONE", taskHasDueDate = true }: StageActionPanelProps) {
  const text = stageRunStatusText(stage, taskHasDueDate);
  if (text === "") return null;
  const fields = { stageId: stage.id };
  return (
    <div className="stack">
      <p className="foot-note">{text}</p>
      {stage.actionType === "FORM_REQUEST" && !stage.linkedRecordId ? <FormActionButton label="Send the form" doneText="Form sent" action={sendStageFormAction} fields={fields} variant="primary" /> : null}
      {stage.actionType === "DOCUMENT_REQUEST" && !stage.linkedRecordId ? <FormActionButton label="Send the request" doneText="Request sent" action={sendStageRequestAction} fields={fields} variant="primary" /> : null}
      {stage.actionType === "CREATE_SERVICE" ? <FormActionButton label="Create the service" doneText="Service created" action={createStageServiceAction} fields={fields} variant="primary" /> : null}
      {stage.actionType === "AGENT_STEP" && stage.decidedAt ? (
        <>
          {stage.decisionNote ? <p className="foot-note">{(stage.decidedByName ?? "Score") + ": " + stage.decisionNote}</p> : null}
          <FormActionButton
            label="Confirm and complete"
            action={confirmAgentStageReportAction}
            fields={{ ...fields, reportedAt: stage.decidedAt ? stage.decidedAt.toISOString() : "" }}
            variant="primary"
          />
        </>
      ) : null}
      {stage.actionType === "AGENT_STEP" && !stage.linkedRecordId ? (
        scoreOn ? (
          <FormActionButton label="Hand to Score" doneText="Handed to Score" action={handStageToScoreAction} fields={fields} variant="primary" />
        ) : (
          <p className="foot-note">Score is switched off, so this stage cannot be handed over. Complete it by hand.</p>
        )
      ) : null}
      {stage.actionType === "APPROVAL" ? <ApprovalForm stageId={stage.id} mode={approvalMode} /> : null}
    </div>
  );
}
