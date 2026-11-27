"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { AddFieldForm } from "./AddFieldForm";

// "Add field" at the end of the list: opens the add-question form in a dialog.
export function AddFieldButton({ formId }: { formId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button icon="plus" onClick={() => setOpen(true)}>
        Add field
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Add a question">
        <h2>Add a question</h2>
        <AddFieldForm formId={formId} />
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}
