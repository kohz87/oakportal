"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { SetPeriodForm } from "./SetPeriodForm";

export function SetPeriodButton({ companyId }: { companyId: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
        Set a period
      </Button>
      <Dialog open={open} onClose={close} label="Set a financial period">
        <h2>Set a financial period</h2>
        <SetPeriodForm companyId={companyId} onDone={close} />
      </Dialog>
    </>
  );
}
