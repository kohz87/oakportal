"use client";

import { Children, useCallback, useState, type ReactNode } from "react";
import { Button, Dialog } from "@/components/ui";
import { ConfirmMenu } from "../../_shared/ConfirmMenu";
import { AddContactDetailForm } from "./AddContactDetailForm";

export interface AddContactDetailButtonProps {
  contactId: string;
  /** One "Remove <detail>" item per email, phone or other detail, in the Remove menu (each asks first). */
  children?: ReactNode;
  companyOptions?: readonly { value: string; label: string }[] | null;
}

// The details card's actions: a labelled Add detail button (its form opens in a dialog) and, when there is something to
// take away, a Remove menu whose items each ask before they delete.
export function AddContactDetailButton({ contactId, children, companyOptions }: AddContactDetailButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <div className="acts">
        <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
          Add detail
        </Button>
        {Children.toArray(children).length > 0 ? (
          <ConfirmMenu label="Remove a detail" text="Remove…">{children}</ConfirmMenu>
        ) : null}
      </div>
      <Dialog open={open} onClose={close} label="Add detail">
        <h2>Add detail</h2>
        {open ? <AddContactDetailForm contactId={contactId} companyOptions={companyOptions} onDone={close} /> : null}
      </Dialog>
    </>
  );
}
