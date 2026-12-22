"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import type { ActionResult } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";
import { pauseAutomationAction } from "../actions/pause-automation-action";

// Pauses an automation that is on. Events that happen while it is paused are not run for it.
export function PauseAutomationButton({ automationId }: { automationId: string }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(pauseAutomationAction, null);
  useEffect(() => {
    if (state && state.ok) router.refresh();
  }, [state, router]);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="automationId" value={automationId} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Pausing…" : "Pause"}
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}
