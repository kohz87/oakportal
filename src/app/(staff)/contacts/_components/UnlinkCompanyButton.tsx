"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/ui";
import { unlinkContactAction } from "../actions/unlink-contact-action";

export interface UnlinkCompanyButtonProps {
  contactId: string;
  companyId: string;
  relationship: string;
  /** The company's name, so the menu item reads "Unlink Kopi Lane Holdings (Director)". */
  name: string;
}

// Ends one role only (an item in the companies card's More menu); other roles the contact holds at the company are kept.
export function UnlinkCompanyButton({ contactId, companyId, relationship, name }: UnlinkCompanyButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  function unlink() {
    setError(null);
    startTransition(async () => {
      const result = await unlinkContactAction({ contactId, companyId, relationship });
      if (result.ok) toast("Link ended");
      else {
        setError(result.error);
        toast(result.error); // the menu may have closed by now, so the inline message alone could be lost
      }
    });
  }

  return (
    <>
      <button type="button" onClick={unlink} disabled={pending}>
        {"Unlink " + name + (relationship ? " (" + relationship + ")" : "")}
      </button>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </>
  );
}
