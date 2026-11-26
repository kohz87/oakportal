"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import type { FeeLineListRow } from "./fee-line-types";
import { FeeLineForm } from "./FeeLineForm";

export interface FeeLineDialogProps {
  companyId: string;
  clientServiceId: string;
  line?: FeeLineListRow;
}

// The button that opens the fee line form: "Add fee" for a new line, "Change" for an existing one.
export function FeeLineDialog({ companyId, clientServiceId, line }: FeeLineDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const title = line ? "Change fee" : "Add fee";
  return (
    <>
      <Button size="sm" variant={line ? "default" : "primary"} onClick={() => setOpen(true)}>
        {line ? "Change" : "Add fee"}
      </Button>
      <Dialog open={open} onClose={close} label={title}>
        <h2>{title}</h2>
        <FeeLineForm key={line?.id ?? "new"} companyId={companyId} clientServiceId={clientServiceId} line={line} onDone={close} />
      </Dialog>
    </>
  );
}
