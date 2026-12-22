"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { NewAutomationForm } from "./NewAutomationForm";

export interface NewAutomationButtonProps {
  forms: { id: string; title: string }[];
  initialFormId?: string;
  defaultOpen?: boolean;
}

// The New automation button and its three-question dialog. A form page can open it with the form already chosen.
export function NewAutomationButton({ forms, initialFormId, defaultOpen = false }: NewAutomationButtonProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        New automation
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="New automation">
        <h2>New automation</h2>
        <NewAutomationForm forms={forms} initialFormId={initialFormId} onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
