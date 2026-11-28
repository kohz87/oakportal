"use client";

import { useActionState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { setBackupLockAction } from "../../actions/set-backup-lock-action";
import type { BackupActionState } from "../../_lib/backup-action-state";
import { formSummaryText } from "../../../../_shared/form-summary-text";
import { failedFieldKeys } from "../../../../_shared/failed-field-keys";

const INITIAL: BackupActionState = {};

// Sets the backup password for the first time.
export function SetBackupLockForm({ onClose }: { onClose: () => void }) {
  const [state, formAction, pending] = useActionState(setBackupLockAction, INITIAL);
  const messages = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <form action={formAction} className="stack">
      <Field label="Backup password">
        <TextInput name="password" type="password" autoComplete="new-password" required />
      </Field>
      <Field label="Type it again">
        <TextInput name="confirmPassword" type="password" autoComplete="new-password" required />
      </Field>
      {formSummaryText(state, failedFieldKeys(state)) ? <p role="alert" className="notice">{formSummaryText(state, failedFieldKeys(state))}</p> : null}
      {messages.map((message, index) => (
        <p key={index} role="alert" className="notice">{message}</p>
      ))}
      <div className="acts dlg-foot">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>Set backup password</Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
    </form>
  );
}
