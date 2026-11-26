"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { decideFieldAction } from "../actions/decide-field-action";

export interface IntakeDecisionButtonsProps {
  fieldId: string;
  decision: "PENDING" | "ACCEPTED" | "REJECTED";
  disabled: boolean;
}

// Accept and Reject for one field. The pressed one shows the decision; PENDING shows neither as pressed.
export function IntakeDecisionButtons({ fieldId, decision, disabled }: IntakeDecisionButtonsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function choose(next: "ACCEPTED" | "REJECTED") {
    setError(null);
    startTransition(async () => {
      const result = await decideFieldAction(fieldId, next);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <span className="acts intake-decide">
      <Button size="sm" variant={decision === "ACCEPTED" ? "primary" : "default"} aria-pressed={decision === "ACCEPTED"} disabled={disabled || pending} onClick={() => choose("ACCEPTED")}>
        Accept
      </Button>
      <Button size="sm" variant={decision === "REJECTED" ? "danger" : "default"} aria-pressed={decision === "REJECTED"} disabled={disabled || pending} onClick={() => choose("REJECTED")}>
        Reject
      </Button>
      {error ? <span role="alert" className="foot-note">{error}</span> : null}
    </span>
  );
}
