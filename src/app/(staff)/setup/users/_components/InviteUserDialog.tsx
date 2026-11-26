"use client";

import { useCallback, useState } from "react";
import { Button, Dialog, type SelectOption } from "@/components/ui";
import { InviteUserForm } from "./InviteUserForm";

export interface InviteUserDialogProps {
  roles: readonly SelectOption[];
}

// Opens the invite form. Closing it discards whatever was typed.
export function InviteUserDialog({ roles }: InviteUserDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Invite user
      </Button>
      <Dialog open={open} onClose={close} label="Invite a user">
        <h2>Invite a user</h2>
        <InviteUserForm roles={roles} onDone={close} />
      </Dialog>
    </>
  );
}
