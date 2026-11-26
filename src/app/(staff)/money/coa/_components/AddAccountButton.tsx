"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import type { CompanyOption } from "@/server/coa/list-company-options";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { createAccountAction } from "../actions/create-account-action";
import { AccountForm } from "./AccountForm";

export interface AddAccountButtonProps {
  accounts: readonly AccountDto[];
  companies: readonly CompanyOption[];
}

// Opens the Add account dialog.
export function AddAccountButton({ accounts, companies }: AddAccountButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Add account
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Add account">
        <h2>Add account</h2>
        <AccountForm
          action={createAccountAction}
          accounts={accounts}
          companies={companies}
          onDone={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      </Dialog>
    </>
  );
}
