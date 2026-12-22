"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { enableAutomationAction, type EnableActionResult } from "../actions/enable-automation-action";

export interface EnableAutomationButtonProps {
  automationId: string;
  // The problems found when the page was drawn (empty when the automation is ready).
  problems: string[];
  // Why it cannot be turned on from this screen right now (for example, unsaved changes).
  unsavedReason?: string;
}

// Turns the automation on. Every reason it cannot be turned on is listed in plain words, and the button says why it is off.
export function EnableAutomationButton({ automationId, problems, unsavedReason }: EnableAutomationButtonProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<EnableActionResult | null, FormData>(enableAutomationAction, null);
  useEffect(() => {
    if (state && state.ok) router.refresh();
  }, [state, router]);
  const shown = state && !state.ok ? state.problems : problems;
  const reason = unsavedReason ?? (problems.length > 0 ? "Fix the problems listed first." : undefined);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="automationId" value={automationId} />
      {shown.length > 0 ? (
        <div className="stack">
          <p>This automation cannot be turned on yet:</p>
          <ul className="list">
            {shown.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <div>
        <Button type="submit" variant="primary" disabled={pending} reason={reason}>
          {pending ? "Turning on…" : "Turn on"}
        </Button>
      </div>
      {state && !state.ok && state.problems.length === 0 ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
