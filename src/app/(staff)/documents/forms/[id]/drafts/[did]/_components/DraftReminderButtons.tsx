"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { draftReminderAction } from "../actions/draft-reminder-actions";
import type { FormActionState } from "../../../../_lib/form-action-state";

// "Send a reminder" for a saved draft: a small form that emails the respondent their resume link.
export function DraftReminderButtons({ formId, draftId }: { formId: string; draftId: string }) {
  const [remindState, remindAction, reminding] = useActionState<FormActionState, FormData>(draftReminderAction, null);
  const error = remindState && !remindState.ok ? remindState.error : null;
  return (
    <>
      <form action={remindAction} className="acts">
        <input type="hidden" name="formId" value={formId} />
        <input type="hidden" name="draftId" value={draftId} />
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
