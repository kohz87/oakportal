"use client";

import { useActionState, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { deleteOakcloudImportAction } from "../actions/delete-oakcloud-import-action";
import type { BackupActionState } from "../../_lib/backup-action-state";

const INITIAL: BackupActionState = {};

// "Delete entry" with a confirm dialog: removes the import entry, its file and its reports. Imported data is kept.
export function DeleteEntryButton({ importId, fileName }: { importId: string; fileName: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(deleteOakcloudImportAction, INITIAL);
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>Delete entry</Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Delete this import entry">
        <h2>Delete {fileName}?</h2>
        <p className="mut">The entry, its file and its preview and import reports are deleted. Template files can no longer be restored from it. Anything already imported stays, and the audit log keeps the history.</p>
        {state.error ? <p className="form-error" role="alert">{state.error}</p> : null}
        <form action={formAction} className="acts">
          <input type="hidden" name="importId" value={importId} />
          <Button onClick={() => setOpen(false)}>Keep</Button>
          <Button type="submit" variant="danger" disabled={pending}>Delete entry</Button>
        </form>
      </Dialog>
    </>
  );
}
