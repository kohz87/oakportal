"use client";

import { useCallback, useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui";
import { ConfirmMenu } from "../../_shared/ConfirmMenu";
import { AddContactDetailForm } from "./AddContactDetailForm";

export interface AddContactDetailButtonProps {
  contactId: string;
  /** One "Remove <detail>" item per email, phone or other detail, shown under Add detail. */
  children?: ReactNode;
}

// The details card's More menu: Add detail opens its form in a dialog beside the menu; Remove items follow it.
export function AddContactDetailButton({ contactId, children }: AddContactDetailButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <ConfirmMenu
        label="More actions for details"
        lead={(closeMenu) => (
          <button type="button" onClick={() => { closeMenu(); setOpen(true); }}>Add detail</button>
        )}
      >
        {children}
      </ConfirmMenu>
      <Dialog open={open} onClose={close} label="Add detail">
        <h2>Add detail</h2>
        <AddContactDetailForm contactId={contactId} onDone={close} />
      </Dialog>
    </>
  );
}
