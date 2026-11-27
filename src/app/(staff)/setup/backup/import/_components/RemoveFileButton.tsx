"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { removeOakcloudImportFileAction } from "../actions/remove-oakcloud-import-file-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// Deletes the stored file. The row and its reports stay, so the record of the import is kept.
export function RemoveFileButton({ importId }: { importId: string }) {
  const [state, formAction, pending] = useActionState(removeOakcloudImportFileAction, INITIAL);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="importId" value={importId} />
      <Button type="submit" disabled={pending}>Remove file</Button>
      {state.message ? <span className="s" role="status">{state.message}</span> : null}
      {state.error ? <span role="alert" className="notice">{state.error}</span> : null}
    </form>
  );
}
