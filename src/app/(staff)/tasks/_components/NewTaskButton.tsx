"use client";

import { useState } from "react";
import { Button, Dialog, type SelectOption } from "@/components/ui";
import type { FixedCompany } from "../../_shared/fixed-company";
import type { PipelineChoice } from "../_lib/pipeline-choice";
import { NewTaskForm } from "./NewTaskForm";

export interface NewTaskButtonProps {
  companies: SelectOption[] | null;
  owners: SelectOption[];
  pipelines: PipelineChoice[];
  /** The version id the Pipeline field starts on ("" for none). */
  defaultPipelineId: string;
  defaultCompanyId?: string;
  /** The signed-in person, when they can own tasks. */
  defaultOwnerId?: string;
  /** Opened from one company's page: that company is filled in and cannot be changed. */
  fixedCompany?: FixedCompany;
  /** The button's words; "Create task" by default. */
  label?: string;
  /** Secondary where another button on the screen is the primary action (the company page's Tasks tab). */
  secondary?: boolean;
}

// The New task button and its dialog.
export function NewTaskButton({ companies, owners, pipelines, defaultPipelineId, defaultCompanyId, defaultOwnerId, fixedCompany, label = "Create task", secondary = false }: NewTaskButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={secondary ? "default" : "primary"} icon="plus" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Create task">
        <h2>Create task</h2>
        <NewTaskForm
          companies={companies}
          owners={owners}
          pipelines={pipelines}
          defaultPipelineId={defaultPipelineId}
          defaultCompanyId={defaultCompanyId}
          defaultOwnerId={defaultOwnerId}
          fixedCompany={fixedCompany}
          onDone={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      </Dialog>
    </>
  );
}
