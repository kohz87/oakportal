"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/ui";
import { removeContactDetailAction } from "../actions/remove-contact-detail-action";

export interface RemoveDetailButtonProps {
  contactId: string;
  detailId: string;
  /** The detail in words ("jane@example.test (Work)"), so the menu item reads "Remove jane@example.test (Work)". */
  label: string;
}

// Removes one detail (an item in the details card's More menu).
export function RemoveDetailButton({ contactId, detailId, label }: RemoveDetailButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await removeContactDetailAction({ detailId, contactId });
      if (result.ok) toast("Detail removed");
      else {
        setError(result.error);
        toast(result.error); // the menu may have closed by now, so the inline message alone could be lost
      }
    });
  }

  return (
    <>
      <button type="button" onClick={remove} disabled={pending}>
        {"Remove " + label}
      </button>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
    </>
  );
}
