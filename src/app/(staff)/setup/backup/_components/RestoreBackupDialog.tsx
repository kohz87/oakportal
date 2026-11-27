"use client";

import { Button, DeferredControl, Dialog, Field, TextInput } from "@/components/ui";
import { RestorePreviewPanel } from "./RestorePreviewPanel";

export interface RestoreBackupDialogProps {
  open: boolean;
  onClose: () => void;
  backupId: string;
  name: string;
  locked: boolean;
}

// The row's Restore dialog. Restoring over the live data comes after launch (DECISIONS.md), so the dialog offers the
// preview, which compares counts and changes nothing, and keeps the red Restore button disabled with its note.
export function RestoreBackupDialog({ open, onClose, backupId, name, locked }: RestoreBackupDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} label={"Restore " + name}>
      <h2>Restore {name}?</h2>
      <p className="mut">Restoring replaces every record and file in this installation with the backup. Preview what would change first.</p>
      <RestorePreviewPanel backupId={backupId} locked={locked} />
      <Field label="Type RESTORE to confirm">
        <TextInput name="confirmRestore" placeholder="RESTORE" disabled autoComplete="off" />
      </Field>
      <div className="acts">
        <Button onClick={onClose}>Cancel</Button>
        <DeferredControl label="Restore" variant="danger" />
      </div>
    </Dialog>
  );
}
