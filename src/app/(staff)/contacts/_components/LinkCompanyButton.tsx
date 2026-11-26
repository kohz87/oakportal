"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { LinkCompanyForm } from "./LinkCompanyForm";

export interface LinkCompanyButtonProps {
  contactId: string;
  companies: readonly { value: string; label: string }[];
}

// Opens the link-company form in a dialog. With no companies to pick from it shows a hint instead.
export function LinkCompanyButton({ contactId, companies }: LinkCompanyButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" icon="link" onClick={() => setOpen(true)}>
        Link company
      </Button>
      <Dialog open={open} onClose={close} label="Link company">
        <h2>Link company</h2>
        {companies.length === 0 ? (
          <>
            <p className="contact-hint">Add a company before linking this contact to one.</p>
            <div className="contact-inline contact-actions-end">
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
