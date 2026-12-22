"use client";

import { Button, TextArea } from "@/components/ui";
import type { ActionResult } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";
import { useKeptForm } from "../../_shared/use-kept-form";
import { dismissStepAction } from "../actions/dismiss-step-action";

// Dismisses a step with a note saying why. The later steps and the run are closed too, so nothing else runs for it.
export function DismissStepButton({ stepRunId }: { stepRunId: string }) {
  const { state, pending, blocked, formProps } = useKeptForm<ActionResult | null>(dismissStepAction, null);
  return (
    <form {...formProps} className="stack">
      <input type="hidden" name="stepRunId" value={stepRunId} />
      <p className="foot-note">Dismissing closes this run. The steps after this one will not run.</p>
      <TextArea name="note" rows={2} maxLength={2000} required aria-label="Why this step is being dismissed" placeholder="Say why, for the record" />
      <div>
        <Button type="submit" size="sm" variant="ghost" disabled={blocked}>
          {pending ? "Dismissing…" : "Dismiss with note"}
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}
