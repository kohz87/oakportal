"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { LinkContactForm } from "./LinkContactForm";

export interface LinkContactButtonProps {
  companyId: string;
}

export function LinkContactButton({ companyId }: LinkContactButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" icon="link" onClick={() => setOpen(true)}>
        Link contact
      </Button>
      <Dialog open={open} onClose={close} label="Link a contact">
        <h2>Link a contact</h2>
        <LinkContactForm companyId={companyId} onDone={close} />
      </Dialog>
    </>
  );
}
