"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { removeOakcloudImportFileAction } from "../actions/remove-oakcloud-import-file-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// Deletes the stored file. The row and its reports stay, so the record of the import is kept. Without the file, template files cannot be restored.
export function RemoveFileButton({ importId }: { importId: string }) {
  const [state, formAction, pending] = useActionState(removeOakcloudImportFileAction, INITIAL);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="importId" value={importId} />
      <Button type="submit" disabled={pending}>Remove file</Button>
      <span className="s">Template files can no longer be restored from it.</span>
      {state.message ? <span className="s" role="status">{state.message}</span> : null}
      {state.error ? <span role="alert" className="notice">{state.error}</span> : null}
    </form>
  );
}
