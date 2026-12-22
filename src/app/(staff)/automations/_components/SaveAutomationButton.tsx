"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import type { ActionResult } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";
import { saveAutomationAction } from "../actions/save-automation-action";

export interface SaveAutomationButtonProps {
  automationId: string;
  payload: string;
  disabled: boolean;
  reason?: string;
}

// Saves the builder's draft. The page is refreshed after a save, so the builder shows what the server kept.
export function SaveAutomationButton({ automationId, payload, disabled, reason }: SaveAutomationButtonProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(saveAutomationAction, null);
  useEffect(() => {
    if (state && state.ok) router.refresh();
  }, [state, router]);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="automationId" value={automationId} />
      <input type="hidden" name="payload" value={payload} />
      <div>
        <Button type="submit" variant="primary" disabled={disabled || pending} reason={reason}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}
