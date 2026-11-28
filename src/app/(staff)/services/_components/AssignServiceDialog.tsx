"use client";

import { useState } from "react";
import { Button, Dialog, type SelectOption } from "@/components/ui";
import { AssignServiceForm } from "./AssignServiceForm";

export interface AssignServiceDialogProps {
  companies: SelectOption[] | null;
  variants: SelectOption[];
}

// The "Add service" button and its dialog. The dialog closes itself once the service is added.
export function AssignServiceDialog({ companies, variants }: AssignServiceDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Add service
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Add service">
        <h2>Add service</h2>
        <AssignServiceForm companies={companies} variants={variants} onDone={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
