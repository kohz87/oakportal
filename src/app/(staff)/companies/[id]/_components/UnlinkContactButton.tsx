"use client";

import { useActionState } from "react";
import type { ActionState } from "../../../_shared/action-result";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { useToastedAction } from "../../../_shared/use-toasted-action";
import { unlinkContactAction } from "../actions/unlink-contact-action";
import { formErrorText } from "./form-error-text";
import { FormMessage } from "./FormMessage";

export interface UnlinkContactButtonProps {
  companyId: string;
  contactId: string;
  relationship: string;
  /** The contact's name, so the menu item reads "Unlink Mei Ling Tan (Director)". */
  name: string;
}

// Ends one role of a contact at this company (an item in the contacts card's More menu). The link row stays in the database.
export function UnlinkContactButton({ companyId, contactId, relationship, name }: UnlinkContactButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(useToastedAction(unlinkContactAction, actionFailureText), null);
  return (
    <form action={formAction}>
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="contactId" value={contactId} />
      <input type="hidden" name="relationship" value={relationship} />
      <button type="submit" disabled={pending}>
        {"Unlink " + name + (relationship ? " (" + relationship + ")" : "")}
      </button>
      <FormMessage message={formErrorText(state, [])} />
    </form>
  );
}
