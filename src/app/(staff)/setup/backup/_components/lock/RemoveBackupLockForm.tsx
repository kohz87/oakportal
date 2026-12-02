"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";

import { Button, Field, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { removeBackupLockAction } from "../../actions/remove-backup-lock-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// Removes the backup password. Needs the current one.
export function RemoveBackupLockForm() {
  const { state, blocked, formProps } = useKeptForm(removeBackupLockAction, INITIAL);
  return (
    <form {...formProps} className="stack">
      <Field label="Current backup password (to remove the lock)">
        <TextInput name="currentPassword" type="password" autoComplete="off" required aria-invalid={state.fieldErrors?.currentPassword ? true : undefined} />
        <FieldMessages name="currentPassword" messages={state.fieldErrors?.currentPassword} />
      </Field>
      <FormError state={state} shownKeys={["currentPassword"]} />
      <div className="acts">
        <Button type="submit" variant="danger" disabled={blocked}>Remove the lock</Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
    </form>
  );
}
