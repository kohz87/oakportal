"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { draftReminderAction } from "../actions/draft-reminder-actions";
import type { FormActionState } from "../../../../_lib/form-action-state";

// "Extend 30 days" and "Send a reminder" for a saved draft. Each is a small form with its own intent.
export function DraftReminderButtons({ formId, draftId }: { formId: string; draftId: string }) {
  const [extendState, extendAction, extending] = useActionState<FormActionState, FormData>(draftReminderAction, null);
  const [remindState, remindAction, reminding] = useActionState<FormActionState, FormData>(draftReminderAction, null);
  const error = (extendState && !extendState.ok ? extendState.error : null) ?? (remindState && !remindState.ok ? remindState.error : null);
  const fields = (intent: string) => (
    <>
      <input type="hidden" name="formId" value={formId} />
      <input type="hidden" name="draftId" value={draftId} />
      <input type="hidden" name="intent" value={intent} />
    </>
  );
  return (
    <>
      <form action={extendAction} className="acts">
        {fields("extend")}
        <Button type="submit" disabled={extending}>
          {extendState?.ok ? "Extended" : "Extend 30 days"}
        </Button>
      </form>
      <form action={remindAction} className="acts">
        {fields("remind")}
        <Button type="submit" variant="primary" icon="send" disabled={reminding}>
          {remindState?.ok ? "Reminder sent" : "Send a reminder"}
        </Button>
      </form>
      {remindState?.ok && remindState.maybeSent ? (
        <p role="status" className="notice">The reminder may have been sent: check the Sent Items of the shared mailbox before sending it again.</p>
      ) : null}
      {error ? <p role="alert" className="notice">{error}</p> : null}
    </>
  );
}
