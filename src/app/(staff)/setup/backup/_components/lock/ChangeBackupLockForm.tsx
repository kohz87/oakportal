"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";

import { Button, Field, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { changeBackupLockAction } from "../../actions/change-backup-lock-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// Changes the backup password. Needs the current one. Says that earlier backups keep the old password.
export function ChangeBackupLockForm({ onClose }: { onClose: () => void }) {
  const { state, blocked, formProps } = useKeptForm(changeBackupLockAction, INITIAL);
  const errors = state.fieldErrors ?? {};
  return (
    <form {...formProps} className="stack">
      <p className="s">Changing the password affects new backups only. Earlier backups keep the password they were made with.</p>
      <Field label="Current backup password">
        <TextInput name="currentPassword" type="password" autoComplete="off" required aria-invalid={errors.currentPassword ? true : undefined} />
        <FieldMessages name="currentPassword" messages={errors.currentPassword} />
      </Field>
      <Field label="New backup password">
        <TextInput name="newPassword" type="password" autoComplete="new-password" required aria-invalid={errors.newPassword ? true : undefined} />
        <FieldMessages name="newPassword" messages={errors.newPassword} />
      </Field>
      <Field label="Type the new password again">
        <TextInput name="confirmPassword" type="password" autoComplete="new-password" required aria-invalid={errors.confirmPassword ? true : undefined} />
        <FieldMessages name="confirmPassword" messages={errors.confirmPassword} />
      </Field>
      <FormError state={state} shownKeys={["currentPassword", "newPassword", "confirmPassword"]} />
      <div className="acts dlg-foot">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Change password</Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
    </form>
  );
}
