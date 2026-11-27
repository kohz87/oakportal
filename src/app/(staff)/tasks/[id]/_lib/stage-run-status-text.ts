type StageForText = {
  actionType: string;
  linkedRecordId: string | null;
  decision: string | null;
  decidedByName: string | null;
  decidedAt: Date | null;
  waitsOnDueDate?: boolean;
};

// The line the stage card shows about what the stage has done so far. taskHasDueDate says whether the task has a due date
// (a Wait until stage that follows the due date cannot end without one).
export function stageRunStatusText(stage: StageForText, taskHasDueDate = true): string {
  if (stage.actionType === "FORM_REQUEST") return stage.linkedRecordId ? "Form sent. This stage completes when the response comes in." : "The form has not been sent yet.";
  if (stage.actionType === "DOCUMENT_REQUEST") return stage.linkedRecordId ? "Request sent. This stage completes when every document is received." : "The request has not been sent yet.";
  if (stage.actionType === "CREATE_SERVICE") return "Creating the service completes this stage.";
  if (stage.actionType === "WAIT_UNTIL") {
    if (stage.waitsOnDueDate && !taskHasDueDate) return "No due date. This task has no due date, so this stage cannot end by itself. Set a due date on the task, or complete the stage by hand.";
    return "This stage completes by itself when its date comes.";
  }
  if (stage.actionType === "AGENT_STEP" && stage.decidedAt) return "Score reported done. Read the report, then confirm to complete this stage.";
  if (stage.actionType === "AGENT_STEP") return stage.linkedRecordId ? "Handed to Score. Score's done report waits here for a person to confirm it." : "Hand this stage to Score, or complete it by hand.";
  if (stage.actionType === "APPROVAL") {
    if (stage.decision === "APPROVED") return "Approved" + (stage.decidedByName ? " by " + stage.decidedByName : "") + ", but the stage did not complete. Approve again to finish it.";
    if (stage.decision === "REJECTED") return "Rejected" + (stage.decidedByName ? " by " + stage.decidedByName : "") + ". The stage stays open until it is approved.";
    return "Waiting for the approver.";
  }
  return "";
}
