"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { AddSectionForm } from "./AddSectionForm";

// The Add section button and its dialog. Cancelling adds nothing.
export function AddSectionButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Add section
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Add section">
        <h2>Add section</h2>
        <AddSectionForm onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
