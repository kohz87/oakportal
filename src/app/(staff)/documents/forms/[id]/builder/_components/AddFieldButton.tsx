"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { AddFieldForm } from "./AddFieldForm";

// "Add field" at the end of the list: opens the add-question form in a dialog.
export function AddFieldButton({ formId }: { formId: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button icon="plus" onClick={() => setOpen(true)}>
        Add field
      </Button>
      <Dialog open={open} onClose={close} label="Add a question">
        <h2>Add a question</h2>
        <AddFieldForm formId={formId} onClose={close} />
      </Dialog>
    </>
  );
}
