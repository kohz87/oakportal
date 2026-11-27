"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { EndOfficerForm } from "./EndOfficerForm";

export interface EndOfficerButtonProps {
  companyId: string;
  officerId: string;
  name: string;
}

export function EndOfficerButton({ companyId, officerId, name }: EndOfficerButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        End appointment
      </Button>
      <Dialog open={open} onClose={close} label="End appointment">
        <h2>End appointment</h2>
        <EndOfficerForm companyId={companyId} officerId={officerId} name={name} onDone={close} />
      </Dialog>
    </>
  );
}
