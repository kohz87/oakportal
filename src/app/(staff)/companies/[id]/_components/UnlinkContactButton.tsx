"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { unlinkContactAction } from "../actions/unlink-contact-action";
import { formErrorText } from "./form-error-text";
import { FormMessage } from "./FormMessage";

export interface UnlinkContactButtonProps {
  companyId: string;
  contactId: string;
  relationship: string;
}

// Ends one role of a contact at this company. The link row stays in the database.
export function UnlinkContactButton({ companyId, contactId, relationship }: UnlinkContactButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(unlinkContactAction, null);
  return (
    <form action={formAction} className="co-owner">
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="contactId" value={contactId} />
      <input type="hidden" name="relationship" value={relationship} />
      <Button type="submit" size="sm" variant="ghost" disabled={pending}>
        Unlink
      </Button>
      <FormMessage message={formErrorText(state)} />
    </form>
  );
}
