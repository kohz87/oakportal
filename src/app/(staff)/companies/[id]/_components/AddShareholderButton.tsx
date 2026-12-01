"use client";

import { useCallback, useState } from "react";
import { Button, Dialog, type SelectOption } from "@/components/ui";
import { AddShareholderForm } from "./AddShareholderForm";

export interface AddShareholderButtonProps {
  companyId: string;
  contacts: SelectOption[];
  currentTotal: string;
}

export function AddShareholderButton({ companyId, contacts, currentTotal }: AddShareholderButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
        Add shareholder
      </Button>
      <Dialog open={open} onClose={close} label="Add shareholder">
        <h2>Add shareholder</h2>
        <AddShareholderForm companyId={companyId} contacts={contacts} currentTotal={currentTotal} onDone={close} />
      </Dialog>
    </>
  );
}
