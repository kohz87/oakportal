"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { FormSummary } from "@/app/(staff)/_shared/FormSummary";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { Button, Dialog } from "@/components/ui";

export interface ScreeningDialogFormProps {
  /** On the button that opens it, and its heading. */
  label: string;
  saved: string;
  submit: string;
  action: (state: ActionState, formData: FormData) => Promise<ActionResult>;
  shownKeys: readonly string[];
  children: (errors: Record<string, string[] | undefined>) => ReactNode;
}

// A button of the Screening card with its form in a dialog, which stays open on an error and closes once it is saved.
export function ScreeningDialogForm({ label, saved, submit, action, shownKeys, children }: ScreeningDialogFormProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { state, blocked, formProps } = useKeptForm<ActionState>(action, null, saved);
  useEffect(() => {
    if (state?.ok) close();
  }, [state, close]);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog open={open} onClose={close} label={label}>
        <h2>{label}</h2>
        <form {...formProps} className="stack">
          <FormSummary state={state} shownKeys={[...shownKeys]} />
          {children(state && !state.ok ? state.fieldErrors : {})}
          <div className="acts end">
            <Button onClick={close}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={blocked}>
              {submit}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
