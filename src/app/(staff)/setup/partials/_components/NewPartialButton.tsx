"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { NewPartialForm } from "./NewPartialForm";

// The New partial button and its name dialog. Cancelling creates nothing.
export function NewPartialButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        New partial
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="New partial">
        <h2>New partial</h2>
        <NewPartialForm onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
