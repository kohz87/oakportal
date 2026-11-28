"use client";

import { useActionState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { changeBackupLockAction } from "../../actions/change-backup-lock-action";
import type { BackupActionState } from "../../_lib/backup-action-state";
import { formSummaryText } from "../../../../_shared/form-summary-text";
import { failedFieldKeys } from "../../../../_shared/failed-field-keys";

const INITIAL: BackupActionState = {};

// Changes the backup password. Needs the current one. Says that earlier backups keep the old password.
export function ChangeBackupLockForm({ onClose }: { onClose: () => void }) {
  const [state, formAction, pending] = useActionState(changeBackupLockAction, INITIAL);
  const messages = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <form action={formAction} className="stack">
      <p className="s">Changing the password affects new backups only. Earlier backups keep the password they were made with.</p>
      <Field label="Current backup password">
        <TextInput name="currentPassword" type="password" autoComplete="off" required />
      </Field>
      <Field label="New backup password">
        <TextInput name="newPassword" type="password" autoComplete="new-password" required />
      </Field>
      <Field label="Type the new password again">
        <TextInput name="confirmPassword" type="password" autoComplete="new-password" required />
      </Field>
      {formSummaryText(state, failedFieldKeys(state)) ? <p role="alert" className="notice">{formSummaryText(state, failedFieldKeys(state))}</p> : null}
      {messages.map((message, index) => (
        <p key={index} role="alert" className="notice">{message}</p>
      ))}
      <div className="acts dlg-foot">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>Change password</Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
    </form>
  );
}
