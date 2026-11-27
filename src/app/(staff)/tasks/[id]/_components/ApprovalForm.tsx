"use client";

import { useState, useTransition } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import { decideStageApprovalAction } from "../../actions/decide-stage-approval-action";

export interface ApprovalFormProps {
  stageId: string;
}

// The approver's Approve and Reject buttons with a note. The server checks that this person is the approver.
export function ApprovalForm({ stageId }: ApprovalFormProps) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  function decide(decision: "APPROVED" | "REJECTED") {
    const formData = new FormData();
    formData.set("stageId", stageId);
    formData.set("decision", decision);
    formData.set("note", note);
    start(async () => {
      const result = await decideStageApprovalAction(null, formData);
      setError(result.ok ? null : result.error);
    });
  }

  return (
    <div className="stack">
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
          Approve
        </Button>
        <Button variant="danger" disabled={pending} onClick={() => decide("REJECTED")}>
          Reject
        </Button>
      </div>
    </div>
  );
}
