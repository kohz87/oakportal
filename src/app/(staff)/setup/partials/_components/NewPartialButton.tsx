"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { NewPartialForm } from "./NewPartialForm";

// The New Word partial button and its name dialog. Cancelling creates nothing.
export function NewPartialButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        New Word partial
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="New Word partial">
        <h2>New Word partial</h2>
        <NewPartialForm onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
