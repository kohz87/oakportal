"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { AddContactDetailForm } from "./AddContactDetailForm";

// Opens the add-detail form in a dialog.
export function AddContactDetailButton({ contactId }: { contactId: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
        Add detail
      </Button>
      <Dialog open={open} onClose={close} label="Add detail">
        <h2>Add detail</h2>
        <AddContactDetailForm contactId={contactId} onDone={close} />
      </Dialog>
    </>
  );
}
