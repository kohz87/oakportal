"use client";

import { useActionState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { removeBackupLockAction } from "../../actions/remove-backup-lock-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// Removes the backup password. Needs the current one.
export function RemoveBackupLockForm() {
  const [state, formAction, pending] = useActionState(removeBackupLockAction, INITIAL);
  return (
    <form action={formAction} className="stack">
      <Field label="Current backup password (to remove the lock)">
        <TextInput name="currentPassword" type="password" autoComplete="off" required />
      </Field>
      {state.error ? <p role="alert" className="notice">{state.error}</p> : null}
      <div className="acts dlg-foot">
        <Button type="submit" variant="danger" disabled={pending}>Remove the lock</Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
    </form>
  );
}
