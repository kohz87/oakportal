"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { EditServiceForm, type EditServiceFormProps } from "./EditServiceForm";

// The "Edit service" button and its dialog.
export function EditServiceDialog(props: Omit<EditServiceFormProps, "onDone" | "onCancel">) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Edit service</Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Edit service">
        <h2>Edit service</h2>
        <EditServiceForm {...props} onDone={() => setOpen(false)} onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
