"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import type { ButtonSize } from "@/components/ui/buttonClasses";
import { LogCommunicationForm, type LogCompanyOption } from "./LogCommunicationForm";

export interface LogCommunicationButtonProps {
  /** The companies to choose from. Left out when the person cannot read companies and none is fixed; the button is then not offered. */
  companies?: readonly LogCompanyOption[];
  /** Set on a company's own page: the entry is logged against this company and the company box is not shown. */
  companyId?: string;
  label?: string;
  /** Small in card headers (the default); normal size in a page head beside other buttons. */
  size?: ButtonSize;
}

// A visible Log a call or note button; its form opens in a dialog.
export function LogCommunicationButton({ companies, companyId, label = "Log a call or note", size = "sm" }: LogCommunicationButtonProps) {
  const [open, setOpen] = useState(false);
  if (!companies && !companyId) return null;
  return (
    <>
      <Button size={size} icon="plus" onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Log a communication">
        <h2>Log a communication</h2>
        <LogCommunicationForm companies={companyId ? undefined : companies} companyId={companyId} onDone={() => setOpen(false)} onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
