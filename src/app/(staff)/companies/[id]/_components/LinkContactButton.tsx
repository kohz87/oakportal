"use client";

import { useCallback, useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui";
import { ConfirmMenu } from "../../../_shared/ConfirmMenu";
import { LinkContactForm } from "./LinkContactForm";

export interface LinkContactButtonProps {
  companyId: string;
  /** One "Unlink <name>" item per linked contact, shown under Link contact. */
  children?: ReactNode;
}

// The contacts card's More menu: Link contact opens its dialog beside the menu; each linked contact's Unlink sits below it.
export function LinkContactButton({ companyId, children }: LinkContactButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <ConfirmMenu
        label="More actions for contacts"
        lead={(closeMenu) => (
          <button type="button" onClick={() => { closeMenu(); setOpen(true); }}>Link contact</button>
        )}
      >
        {children}
      </ConfirmMenu>
      <Dialog open={open} onClose={close} label="Link a contact">
        <h2>Link a contact</h2>
        <LinkContactForm companyId={companyId} onDone={close} />
      </Dialog>
    </>
  );
}
