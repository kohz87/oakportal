"use client";

import { useState, useTransition } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import { decideStageApprovalAction } from "../../actions/decide-stage-approval-action";

export interface ApprovalFormProps {
  stageId: string;
  // MANAGER: someone else is the named approver; this person holds tasks:approve and decides as manager (audited).
  mode: "APPROVER" | "MANAGER" | "NONE";
}

// The approver's Approve and Reject buttons with a note. The server checks that this person is the approver, or a manager.
export function ApprovalForm({ stageId, mode }: ApprovalFormProps) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (mode === "NONE") return <p className="foot-note">Only the approver of this stage can decide it.</p>;
  const manager = mode === "MANAGER";

  function decide(decision: "APPROVED" | "REJECTED") {
    const formData = new FormData();
    formData.set("stageId", stageId);
    formData.set("decision", decision);
    formData.set("note", note);
    if (manager) formData.set("asManager", "1");
    start(async () => {
      const result = await decideStageApprovalAction(null, formData);
      setError(result.ok ? null : result.error);
    });
  }

  return (
    <div className="stack">
      {manager ? <p className="foot-note">You are not the named approver. You can decide as manager; this is recorded in the history.</p> : null}
      <Field label="Note (optional)">
        <TextArea rows={2} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />
      </Field>
      {error ? (
        <p role="alert" className="form-error full">
          {error}
        </p>
      ) : null}
      <div className="acts">
        <Button variant="primary" disabled={pending} onClick={() => decide("APPROVED")}>
          {manager ? "Approve as manager" : "Approve"}
        </Button>
        <Button variant="danger" disabled={pending} onClick={() => decide("REJECTED")}>
          {manager ? "Reject as manager" : "Reject"}
        </Button>
      </div>
    </div>
  );
}
