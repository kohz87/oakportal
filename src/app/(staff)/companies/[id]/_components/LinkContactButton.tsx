"use client";

import { Children, useCallback, useState, type ReactNode } from "react";
import { Button, Dialog } from "@/components/ui";
import { ConfirmMenu } from "../../../_shared/ConfirmMenu";
import { LinkContactForm } from "./LinkContactForm";

export interface LinkContactButtonProps {
  companyId: string;
  /** One "Unlink <name>" item per linked contact, in the Unlink menu (each asks first). */
  children?: ReactNode;
}

// The contacts card's actions: a labelled Link contact button (its form opens in a dialog) and an Unlink menu whose items
// each ask before they remove the link.
export function LinkContactButton({ companyId, children }: LinkContactButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
        Link contact
      </Button>
      {Children.toArray(children).length > 0 ? (
        <ConfirmMenu label="Unlink a contact" text="Unlink…">{children}</ConfirmMenu>
      ) : null}
      <Dialog open={open} onClose={close} label="Link a contact">
        <h2>Link a contact</h2>
        <LinkContactForm companyId={companyId} onDone={close} />
      </Dialog>
    </>
  );
}
