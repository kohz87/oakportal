"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { CreateRoleForm } from "./CreateRoleForm";

// Opens the new-role form. The created role opens straight away, with no permissions yet.
export function CreateRoleDialog() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Create role
      </Button>
      <Dialog open={open} onClose={close} label="Create a role">
        <h2>Create a role</h2>
        <CreateRoleForm onDone={close} />
      </Dialog>
    </>
  );
}
