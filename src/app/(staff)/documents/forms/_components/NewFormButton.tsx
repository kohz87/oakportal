"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { NewFormForm } from "./NewFormForm";

// Header "New form" and its name dialog. Cancelling creates nothing.
export function NewFormButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        New form
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="New form">
        <h2>New form</h2>
        <NewFormForm onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
