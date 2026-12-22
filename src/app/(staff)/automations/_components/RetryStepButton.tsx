"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { FormError } from "../../_shared/FormError";
import { retryStepAction, type RetryActionResult } from "../actions/retry-step-action";

// Puts a step that needs attention back in the queue. It is then run again on the next pass of the runner. When the server asks for a
// confirmation, its sentence is shown and the button becomes "Retry anyway".
export function RetryStepButton({ stepRunId }: { stepRunId: string }) {
  const [state, formAction, pending] = useActionState<RetryActionResult | null, FormData>(retryStepAction, null);
  const confirming = state !== null && !state.ok && "needsConfirm" in state;
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="stepRunId" value={stepRunId} />
      {confirming ? <input type="hidden" name="confirmed" value="yes" /> : null}
      <div>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Retrying…" : confirming ? "Retry anyway" : "Retry"}
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}
