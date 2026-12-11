"use client";

import { Children, useCallback, useState, type ReactNode } from "react";
import { Button, Dialog } from "@/components/ui";
import { ConfirmMenu } from "../../_shared/ConfirmMenu";
import { LinkCompanyForm } from "./LinkCompanyForm";

export interface LinkCompanyButtonProps {
  contactId: string;
  /** Null when the person cannot read companies: the Link company button is then left out. */
  companies: readonly { value: string; label: string }[] | null;
  /** One "Unlink <company>" item per role, in the Unlink menu (each asks first). */
  children?: ReactNode;
}

// The companies card's actions: a labelled Link company button (its form opens in a dialog; with no companies to pick
// from it shows a hint instead) and an Unlink menu whose items each ask before they remove the link.
export function LinkCompanyButton({ contactId, companies, children }: LinkCompanyButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <div className="acts">
        {companies ? (
          <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
            Link company
          </Button>
        ) : null}
        {Children.toArray(children).length > 0 ? (
          <ConfirmMenu label="Unlink a company" text="Unlink…">{children}</ConfirmMenu>
        ) : null}
      </div>
      <Dialog open={open} onClose={close} label="Link company">
        <h2>Link company</h2>
        {companies === null || companies.length === 0 ? (
          <>
            <p className="foot-note">Add a company before linking this contact to one.</p>
            <div className="acts end">
              <Button onClick={close}>Close</Button>
            </div>
          </>
        ) : (
          <LinkCompanyForm contactId={contactId} companies={companies} onDone={close} />
        )}
      </Dialog>
    </>
  );
}
