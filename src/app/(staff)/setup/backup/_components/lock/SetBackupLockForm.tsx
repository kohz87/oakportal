"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";

import { Button, Field, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { setBackupLockAction } from "../../actions/set-backup-lock-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// Sets the backup password for the first time.
export function SetBackupLockForm({ onClose }: { onClose: () => void }) {
  const { state, blocked, formProps } = useKeptForm(setBackupLockAction, INITIAL);
  const errors = state.fieldErrors ?? {};
  return (
    <form {...formProps} className="stack">
      <Field label="Backup password">
        <TextInput name="password" type="password" autoComplete="new-password" required aria-invalid={errors.password ? true : undefined} />
        <FieldMessages name="password" messages={errors.password} />
      </Field>
      <Field label="Type it again">
        <TextInput name="confirmPassword" type="password" autoComplete="new-password" required aria-invalid={errors.confirmPassword ? true : undefined} />
        <FieldMessages name="confirmPassword" messages={errors.confirmPassword} />
      </Field>
      <FormError state={state} shownKeys={["password", "confirmPassword"]} />
      <div className="acts dlg-foot">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Set backup password</Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
    </form>
  );
}
