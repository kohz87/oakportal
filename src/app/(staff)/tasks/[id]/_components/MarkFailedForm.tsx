"use client";

import { useActionState, useState } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { failureMessages } from "../../../_shared/field-error-messages";
import { markTaskFailedAction } from "../../actions/mark-task-failed-action";

// "Mark failed": opens a small form that asks why, so the reason is kept with the task.
export function MarkFailedForm({ taskId }: { taskId: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<ActionState, FormData>(markTaskFailedAction, null);
  const messages = failureMessages(state);
  if (!open) {
    return (
      <Button variant="danger" data-keep-open="" onClick={() => setOpen(true)}>
        Mark failed
      </Button>
    );
  }
  return (
    <form action={formAction} className="stack">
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
          Cancel
        </Button>
      </div>
    </form>
  );
}
