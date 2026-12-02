"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";

import { Button, Field, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { previewOakcloudImportAction } from "../actions/preview-oakcloud-import-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// Asks for the backup password and starts a preview. The password is used once and never stored.
export function PreviewForm({ importId }: { importId: string }) {
  const { state, blocked, formProps } = useKeptForm(previewOakcloudImportAction, INITIAL);
  return (
    <form {...formProps} className="stack">
      <input type="hidden" name="importId" value={importId} />
      <Field label="Backup password">
        <TextInput name="password" type="password" autoComplete="off" required aria-invalid={state.fieldErrors?.password ? true : undefined} />
        <FieldMessages name="password" messages={state.fieldErrors?.password} />
      </Field>
      <FormError state={state} shownKeys={["password"]} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={blocked}>Preview backup</Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
    </form>
  );
}
