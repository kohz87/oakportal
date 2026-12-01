"use client";

import { useState } from "react";
import { Button, Dialog, type SelectOption } from "@/components/ui";
import type { ButtonSize } from "@/components/ui/buttonClasses";
import type { FixedCompany } from "../../_shared/fixed-company";
import { AssignServiceForm } from "./AssignServiceForm";

export interface AssignServiceDialogProps {
  companies: SelectOption[] | null;
  variants: SelectOption[];
  /** Opened from one company's page: that company is filled in and cannot be changed. */
  fixedCompany?: FixedCompany;
  size?: ButtonSize;
}

// The "Add service" button and its dialog. The dialog closes itself once the service is added.
export function AssignServiceDialog({ companies, variants, fixedCompany, size }: AssignServiceDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" size={size} icon="plus" onClick={() => setOpen(true)}>
        Add service
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Add service">
        <h2>Add service</h2>
        <AssignServiceForm companies={companies} variants={variants} fixedCompany={fixedCompany} onDone={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
