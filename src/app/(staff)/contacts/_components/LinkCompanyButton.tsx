"use client";

import { useCallback, useState, type ReactNode } from "react";
import { Button, Dialog } from "@/components/ui";
import { ConfirmMenu } from "../../_shared/ConfirmMenu";
import { LinkCompanyForm } from "./LinkCompanyForm";

export interface LinkCompanyButtonProps {
  contactId: string;
  /** Null when the person cannot read companies: the Link company item is then left out. */
  companies: readonly { value: string; label: string }[] | null;
  /** One "Unlink <company>" item per role, shown under Link company. */
  children?: ReactNode;
}

// The companies card's More menu: Link company opens its form in a dialog beside the menu (with no companies to pick
// from it shows a hint instead); each role's Unlink follows it.
export function LinkCompanyButton({ contactId, companies, children }: LinkCompanyButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <ConfirmMenu
        label="More actions for companies"
        lead={(closeMenu) =>
          companies ? <button type="button" onClick={() => { closeMenu(); setOpen(true); }}>Link company</button> : null
        }
      >
        {children}
      </ConfirmMenu>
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
