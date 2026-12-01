"use client";

import { codeLabel } from "@/lib/labels/code-label";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { useMenuConfirm } from "../../../_shared/use-menu-confirm";
import { unlinkContactAction } from "../actions/unlink-contact-action";

export interface UnlinkContactButtonProps {
  companyId: string;
  contactId: string;
  relationship: string;
  /** The contact's name, so the menu item reads "Unlink Mei Ling Tan (Director)". */
  name: string;
}

// Ends one role of a contact at this company (an item in a person's Unlink menu when they hold several roles). The menu closes and a confirmation
// asks first. The link row stays in the database.
export function UnlinkContactButton({ companyId, contactId, relationship, name }: UnlinkContactButtonProps) {
  const { ask } = useMenuConfirm();
  const text = name + (relationship ? " (" + codeLabel(relationship) + ")" : "");
  return (
    <button
      type="button"
      onClick={() =>
        ask({
          title: "Unlink this contact?",
          body: <p>{text + " is no longer linked to this company. Any other roles they hold here stay. The change is kept in the audit history."}</p>,
          confirmLabel: "Unlink",
          successToast: "Link ended",
          run: async () => {
            const formData = new FormData();
            formData.set("companyId", companyId);
            formData.set("contactId", contactId);
            formData.set("relationship", relationship);
            const result = await unlinkContactAction(null, formData);
            return result.ok ? null : (actionFailureText(result) ?? "Couldn't unlink. Try again.");
          },
        })
      }
    >
      {"Unlink " + text}
    </button>
  );
}
