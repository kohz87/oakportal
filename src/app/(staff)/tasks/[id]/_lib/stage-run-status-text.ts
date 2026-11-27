// The line the stage card shows about what the stage has done so far.
export function stageRunStatusText(stage: { actionType: string; linkedRecordId: string | null; decision: string | null; decidedByName: string | null; decidedAt: Date | null }): string {
  if (stage.actionType === "FORM_REQUEST") return stage.linkedRecordId ? "Form sent. This stage completes when the response comes in." : "The form has not been sent yet.";
  if (stage.actionType === "DOCUMENT_REQUEST") return stage.linkedRecordId ? "Request sent. This stage completes when every document is received." : "The request has not been sent yet.";
  if (stage.actionType === "CREATE_SERVICE") return "Creating the service completes this stage.";
  if (stage.actionType === "WAIT_UNTIL") return "This stage completes by itself when its date comes.";
  if (stage.actionType === "AGENT_STEP" && stage.decidedAt) return "Score reported done. Read the report, then confirm to complete this stage.";
  if (stage.actionType === "AGENT_STEP") return stage.linkedRecordId ? "Handed to Score. Score's done report waits here for a person to confirm it." : "Hand this stage to Score, or complete it by hand.";
  if (stage.actionType === "APPROVAL") {
    if (stage.decision === "REJECTED") return "Rejected" + (stage.decidedByName ? " by " + stage.decidedByName : "") + ". The stage stays open until it is approved.";
    return "Waiting for the approver.";
  }
  return "";
}
