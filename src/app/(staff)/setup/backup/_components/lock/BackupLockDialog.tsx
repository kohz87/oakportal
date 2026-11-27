"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { ChangeBackupLockForm } from "./ChangeBackupLockForm";
import { RemoveBackupLockForm } from "./RemoveBackupLockForm";
import { SetBackupLockForm } from "./SetBackupLockForm";

// The card's one full-width button ("Change password", or "Set password" while none is set), laid out like a field
// (label above, input height) so it lines up with the Scheduled backups boxes beside it, and the dialog with the forms
// behind it. Passwords are never shown back.
export function BackupLockDialog({ locked }: { locked: boolean }) {
  const [open, setOpen] = useState(false);
  const label = locked ? "Change password" : "Set password";
  return (
    <>
      <div className="field">
        Password
        <Button className="block-btn field-btn" onClick={() => setOpen(true)}>{label}</Button>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} label={label}>
        <h2>{locked ? "Change the backup password" : "Set a backup password"}</h2>
        <div className="stack form-gap">
          {locked ? (
            <>
              <p className="s">Earlier backups keep the password they were made with. A locked backup can be opened with its password alone, offline.</p>
              <ChangeBackupLockForm />
              <RemoveBackupLockForm />
            </>
          ) : (
            <>
              <p className="s">Once a password is set, every backup made after that is encrypted with it.</p>
              <SetBackupLockForm />
            </>
          )}
        </div>
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}
