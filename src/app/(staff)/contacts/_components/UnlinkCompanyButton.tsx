"use client";

import { useState, useTransition } from "react";
import { Button, useToast } from "@/components/ui";
import { unlinkContactAction } from "../actions/unlink-contact-action";

export interface UnlinkCompanyButtonProps {
  contactId: string;
  companyId: string;
  relationship: string;
}

// Ends one role only; other roles the contact holds at the company are kept.
export function UnlinkCompanyButton({ contactId, companyId, relationship }: UnlinkCompanyButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  function unlink() {
    setError(null);
    startTransition(async () => {
      const result = await unlinkContactAction({ contactId, companyId, relationship });
      if (result.ok) toast("Link ended");
      else setError(result.error);
    });
  }

  return (
    <span className="contact-inline">
      <Button size="sm" variant="ghost" onClick={unlink} disabled={pending}>
        Unlink
      </Button>
      {error ? <p className="contact-error" role="alert">{error}</p> : null}
    </span>
  );
}
