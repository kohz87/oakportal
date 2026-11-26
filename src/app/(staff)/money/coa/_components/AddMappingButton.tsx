"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import type { CompanyOption } from "@/server/coa/list-company-options";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { createMappingAction } from "../actions/create-mapping-action";
import { MappingForm } from "./MappingForm";

export interface AddMappingButtonProps {
  accounts: readonly AccountDto[];
  companies: readonly CompanyOption[];
}

// Opens the Add mapping dialog.
export function AddMappingButton({ accounts, companies }: AddMappingButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Add mapping
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Add mapping">
        <h2>Add mapping</h2>
        <MappingForm
          action={createMappingAction}
          accounts={accounts}
          companies={companies}
          onDone={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      </Dialog>
    </>
  );
}
