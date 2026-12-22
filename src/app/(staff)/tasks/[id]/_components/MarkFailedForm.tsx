"use client";

import { useActionState, useContext, useEffect, useRef, useState } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import { FORM_SAVED_EVENT } from "@/components/ui/form-saved-event";
import { ToastContext } from "@/components/ui/ToastContext";
import type { ActionState } from "../../../_shared/action-result";
import { failureMessages } from "../../../_shared/field-error-messages";
import { markTaskFailedAction } from "../../actions/mark-task-failed-action";

// "Mark failed": opens a small form that asks why, so the reason is kept with the task.
export function MarkFailedForm({ taskId }: { taskId: string }) {
  const [open, setOpen] = useState(false);
  const api = useContext(ToastContext);
  const formRef = useRef<HTMLFormElement>(null);
  // Said here, while the form is still on the page: a failed task takes this form away with the same answer, so an effect would never
  // run, and the drawer around it would still ask "Discard what you typed?".
  const [state, formAction, pending] = useActionState<ActionState, FormData>(async (previous, data) => {
    const result = await markTaskFailedAction(previous, data);
    if (result.ok) {
      formRef.current?.dispatchEvent(new Event(FORM_SAVED_EVENT, { bubbles: true }));
      api?.toast("Task marked as failed");
    }
    return result;
  }, null);
  const messages = failureMessages(state);
  // The menu stays open while the form is filled in (so an error shows); once the task is marked failed it closes.
  useEffect(() => {
    if (!state?.ok) return;
    formRef.current?.closest("details")?.removeAttribute("open");
    // Reopening the menu shows the "Mark failed" opener again, not the filled-in form.
    setOpen(false);
  }, [state]);
  if (!open) {
    return (
      <Button variant="danger" data-keep-open="" onClick={() => setOpen(true)}>
        Mark failed
      </Button>
    );
  }
  return (
    <form
      ref={formRef}
      action={formAction}
      className="stack"
      noValidate
      data-keep-open=""
      onKeyDown={(event) => {
        // Escape closes just this box; the menu and the drawer around it stay (as TaskMoreMenu does for itself).
        if (event.key !== "Escape" || pending) return;
        event.nativeEvent.stopImmediatePropagation();
        setOpen(false);
      }}
    >
      <input type="hidden" name="taskId" value={taskId} />
      <Field label="Why did it fail?">
        <TextArea name="reason" rows={2} maxLength={500} required autoFocus />
      </Field>
      {messages.map((message, index) => (
        <p key={index} role="alert" className="form-error full">
          {message}
        </p>
      ))}
      <div className="acts">
        <Button type="submit" variant="danger" disabled={pending}>
          Mark failed
        </Button>
        <Button onClick={() => setOpen(false)} disabled={pending}>
          Go back
        </Button>
      </div>
    </form>
  );
}
