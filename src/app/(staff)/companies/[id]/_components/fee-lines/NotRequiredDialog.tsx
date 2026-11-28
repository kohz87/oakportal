"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { NotRequiredForm } from "./NotRequiredForm";

export interface NotRequiredDialogProps {
  companyId: string;
  clientServiceId: string;
  serviceName: string;
}

// The "Billing not required" button and its dialog for one service.
export function NotRequiredDialog({ companyId, clientServiceId, serviceName }: NotRequiredDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        Billing not required
      </Button>
      <Dialog open={open} onClose={close} label="Billing not required">
        <h2>No billing for {serviceName}</h2>
        <NotRequiredForm companyId={companyId} clientServiceId={clientServiceId} onDone={close} />
      </Dialog>
    </>
  );
}
