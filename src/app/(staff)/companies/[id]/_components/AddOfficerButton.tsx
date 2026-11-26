"use client";

import { useCallback, useState } from "react";
import { Button, Dialog, type SelectOption } from "@/components/ui";
import { AddOfficerForm } from "./AddOfficerForm";

export interface AddOfficerButtonProps {
  companyId: string;
  contacts: SelectOption[];
}

export function AddOfficerButton({ companyId, contacts }: AddOfficerButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
        Add officer
      </Button>
      <Dialog open={open} onClose={close} label="Add officer">
        <h2>Add officer</h2>
        <AddOfficerForm companyId={companyId} contacts={contacts} onDone={close} />
      </Dialog>
    </>
  );
}
