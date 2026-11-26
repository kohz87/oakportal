"use client";

import { useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { LogCommunicationForm, type LogCompanyOption } from "./LogCommunicationForm";

export interface LogCommunicationButtonProps {
  companies?: readonly LogCompanyOption[];
}

export function LogCommunicationButton({ companies }: LogCommunicationButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Log a call or meeting
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Log a call or meeting">
        <h2>Log a call or meeting</h2>
        <LogCommunicationForm companies={companies} onDone={() => setOpen(false)} onCancel={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
