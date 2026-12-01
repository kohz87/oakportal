"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { LinkContactForm } from "./LinkContactForm";

export interface LinkContactButtonProps {
  companyId: string;
  /** The person may read contacts: the dialog then lists the first contacts as soon as it opens. */
  canReadContacts?: boolean;
}

// The contacts card's labelled Link contact button; its form opens in a dialog. Unlinking is on each row of the table.
export function LinkContactButton({ companyId, canReadContacts = false }: LinkContactButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
        Link contact
      </Button>
      <Dialog open={open} onClose={close} label="Link a contact">
        <h2>Link a contact</h2>
        <LinkContactForm companyId={companyId} canReadContacts={canReadContacts} onDone={close} />
      </Dialog>
    </>
  );
}
