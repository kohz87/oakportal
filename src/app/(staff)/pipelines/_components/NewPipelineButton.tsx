"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { NewPipelineForm } from "./NewPipelineForm";

// The Create pipeline button and its dialog.
export function NewPipelineButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Create pipeline
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Create pipeline">
        <h2>Create pipeline</h2>
        <NewPipelineForm onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
