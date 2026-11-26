"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { RemoveShareholderForm } from "./RemoveShareholderForm";

export interface RemoveShareholderButtonProps {
  companyId: string;
  shareholderId: string;
  name: string;
}

export function RemoveShareholderButton({ companyId, shareholderId, name }: RemoveShareholderButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" variant="danger" onClick={() => setOpen(true)}>
        Remove
      </Button>
      <Dialog open={open} onClose={close} label="Remove shareholder">
        <h2>Remove shareholder</h2>
        <RemoveShareholderForm companyId={companyId} shareholderId={shareholderId} name={name} onDone={close} />
      </Dialog>
    </>
  );
}
