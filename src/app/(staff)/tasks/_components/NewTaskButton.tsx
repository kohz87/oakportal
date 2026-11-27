"use client";

import { useState } from "react";
import { Button, Dialog, type SelectOption } from "@/components/ui";
import { NewTaskForm } from "./NewTaskForm";

export interface NewTaskButtonProps {
  companies: SelectOption[] | null;
  owners: SelectOption[];
  pipelines: SelectOption[];
  defaultCompanyId?: string;
  /** The signed-in person, when they can own tasks. */
  defaultOwnerId?: string;
}

// The New task button and its dialog.
export function NewTaskButton({ companies, owners, pipelines, defaultCompanyId, defaultOwnerId }: NewTaskButtonProps) {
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
          defaultCompanyId={defaultCompanyId}
          defaultOwnerId={defaultOwnerId}
          onDone={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      </Dialog>
    </>
  );
}
