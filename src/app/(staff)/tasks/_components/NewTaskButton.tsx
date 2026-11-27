"use client";

import { useState } from "react";
import { Button, Dialog, type SelectOption } from "@/components/ui";
import { NewTaskForm } from "./NewTaskForm";

export interface NewTaskButtonProps {
  companies: SelectOption[] | null;
  owners: SelectOption[];
  pipelines: SelectOption[];
}

// The New task button and its dialog.
export function NewTaskButton({ companies, owners, pipelines }: NewTaskButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Create task
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Create task">
        <h2>Create task</h2>
        <NewTaskForm
          companies={companies}
          owners={owners}
          pipelines={pipelines}
          onDone={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      </Dialog>
    </>
  );
}
