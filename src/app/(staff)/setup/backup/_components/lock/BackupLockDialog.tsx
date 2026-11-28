"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { ChangeBackupLockForm } from "./ChangeBackupLockForm";
import { RemoveBackupLockForm } from "./RemoveBackupLockForm";
import { SetBackupLockForm } from "./SetBackupLockForm";

// The card's one button ("Change password", or "Set password" while none is set; a normal button, not drawn like a text box)
// and the dialog with the forms behind it. Passwords are never shown back.
export function BackupLockDialog({ locked }: { locked: boolean }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const label = locked ? "Change password" : "Set password";
  return (
    <>
      <div className="acts">
        <Button onClick={() => setOpen(true)}>{label}</Button>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} label={label}>
        <h2>{locked ? "Change the backup password" : "Set a backup password"}</h2>
        <div className="stack form-gap">
          {locked ? (
            <>
              <p className="s">Earlier backups keep the password they were made with. A locked backup can be opened with its password alone, offline.</p>
              <RemoveBackupLockForm />
              <ChangeBackupLockForm onClose={close} />
            </>
          ) : (
            <>
              <p className="s">Once a password is set, every backup made after that is encrypted with it.</p>
              <SetBackupLockForm onClose={close} />
            </>
          )}
        </div>
      </Dialog>
    </>
  );
}
