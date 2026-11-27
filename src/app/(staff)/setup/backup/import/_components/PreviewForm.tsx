"use client";

import { useActionState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { previewOakcloudImportAction } from "../actions/preview-oakcloud-import-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// Asks for the backup password and starts a preview. The password is used once and never stored.
export function PreviewForm({ importId }: { importId: string }) {
  const [state, formAction, pending] = useActionState(previewOakcloudImportAction, INITIAL);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="importId" value={importId} />
      <Field label="Backup password">
        <TextInput name="password" type="password" autoComplete="off" required />
      </Field>
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>Preview backup</Button>
        {state.message ? <span className="s" role="status">{state.message}</span> : null}
      </div>
      {state.error ? <p role="alert" className="notice">{state.error}</p> : null}
    </form>
  );
}
