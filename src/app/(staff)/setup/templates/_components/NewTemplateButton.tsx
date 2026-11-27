"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { NewTemplateForm } from "./NewTemplateForm";

// The New Word template button and its name dialog. Cancelling creates nothing.
export function NewTemplateButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        New Word template
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="New Word template">
        <h2>New Word template</h2>
        <NewTemplateForm onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
