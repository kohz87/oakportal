"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { FormSummary } from "@/app/(staff)/_shared/FormSummary";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { Button, Dialog } from "@/components/ui";

export interface ScreeningDialogFormProps {
  /** On the button that opens it. */
  label: string;
  /** Its heading, when that is not the label, and a line under it. */
  heading?: string;
  about?: string;
  /** Why it can't be opened now. */
  reason?: string;
  /** Beside the buttons at the end. */
  note?: ReactNode;
  saved: string;
  submit: string;
  action: (state: ActionState, formData: FormData) => Promise<ActionResult>;
  shownKeys: readonly string[];
  children: (errors: Record<string, string[] | undefined>) => ReactNode;
}

// A button of the Screening card with its form in a dialog, which stays open on an error and closes once it is saved.
export function ScreeningDialogForm({ label, heading = label, about, reason, note, saved, submit, action, shownKeys, children }: ScreeningDialogFormProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { state, blocked, formProps } = useKeptForm<ActionState>(action, null, saved);
  useEffect(() => {
    if (state?.ok) close();
  }, [state, close]);
  return (
    <>
      <Button size="sm" reason={reason} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog open={open} onClose={close} label={heading}>
        <h2>{heading}</h2>
        {about ? <p className="foot-note">{about}</p> : null}
        <form {...formProps} className="stack">
          <FormSummary state={state} shownKeys={[...shownKeys]} />
          {children(state && !state.ok ? state.fieldErrors : {})}
          <div className="acts end">
            {note ? <b className="acts-note">{note}</b> : null}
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
