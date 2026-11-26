"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { createManualRateAction } from "../actions/create-manual-rate-action";
import { ManualRateForm } from "./ManualRateForm";

// Opens the Add manual rate dialog.
export function AddRateButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Add manual rate
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Add manual rate">
        <h2>Add manual rate</h2>
        <ManualRateForm action={createManualRateAction} onDone={() => setOpen(false)} onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
