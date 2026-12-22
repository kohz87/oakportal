"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { turnOnAiReviewAction } from "../../../../automations/actions/turn-on-ai-review-action";
import type { EnableActionResult } from "../../../../automations/actions/enable-automation-action";

// One click to have AI review each new response to this form. A refusal lists what to fix, in plain words.
export function TurnOnAiReviewButton({ formId }: { formId: string }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<EnableActionResult | null, FormData>(turnOnAiReviewAction, null);
  useEffect(() => {
    if (state && state.ok) router.refresh();
  }, [state, router]);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="formId" value={formId} />
      <div>
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? "Turning on…" : "Turn on AI review"}
        </Button>
      </div>
      {state && !state.ok && state.problems.length > 0 ? (
        <div className="stack" role="alert">
          <p>{state.error}</p>
          <ul className="list">
            {state.problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {state && !state.ok && state.problems.length === 0 ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
