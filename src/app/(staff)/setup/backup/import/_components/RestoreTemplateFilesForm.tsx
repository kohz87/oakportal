"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";

import { Button, Field, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { restoreTemplateFilesAction } from "../actions/restore-template-files-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// Puts back Word files (templates, partials and generated documents) that are missing from storage after an import. It never replaces a file that is there and changes no records.
export function RestoreTemplateFilesForm({ importId }: { importId: string }) {
  const { state, blocked, formProps } = useKeptForm(restoreTemplateFilesAction, INITIAL);
  return (
    <form {...formProps} className="stack">
      <h3>Restore Word files</h3>
      <p className="s">
        If Word templates or generated Word documents from an earlier import will not open because their files are missing, this copies the missing files from
        this backup. Files already on the server are left as they are, and nothing else is changed. Only this workspace is restored, and only an Admin can do it.
      </p>
      <input type="hidden" name="importId" value={importId} />
      <Field label="Backup password">
        <TextInput name="password" type="password" autoComplete="off" required aria-invalid={state.fieldErrors?.password ? true : undefined} />
        <FieldMessages name="password" messages={state.fieldErrors?.password} />
      </Field>
      <FormError state={state} shownKeys={["password"]} />
      <div className="acts">
        <Button type="submit" disabled={blocked}>Restore Word files</Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
    </form>
  );
}
