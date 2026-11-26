"use client";

import { useState, useTransition } from "react";
import { Button, useToast } from "@/components/ui";
import { removeContactDetailAction } from "../actions/remove-contact-detail-action";

export function RemoveDetailButton({ contactId, detailId }: { contactId: string; detailId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await removeContactDetailAction({ detailId, contactId });
      if (result.ok) toast("Detail removed");
      else setError(result.error);
    });
  }

  return (
    <span className="contact-inline">
      <Button size="sm" variant="ghost" onClick={remove} disabled={pending}>
        Remove
      </Button>
      {error ? <p className="contact-error" role="alert">{error}</p> : null}
    </span>
  );
}
