"use client";

import { useMenuConfirm } from "../../_shared/use-menu-confirm";
import { removeContactDetailAction } from "../actions/remove-contact-detail-action";

export interface RemoveDetailButtonProps {
  contactId: string;
  detailId: string;
  /** The detail in words ("jane@example.test (Work)"), so the menu item reads "Remove jane@example.test (Work)". */
  label: string;
}

// Removes one detail (an item in the details card's More menu). The menu closes and a confirmation asks first.
export function RemoveDetailButton({ contactId, detailId, label }: RemoveDetailButtonProps) {
  const { ask } = useMenuConfirm();
  return (
    <button
      type="button"
      onClick={() =>
        ask({
          title: "Remove this detail?",
          body: <p>{label} is taken off this contact. It stays in the audit history.</p>,
          confirmLabel: "Remove detail",
          successToast: "Detail removed",
          run: async () => {
            const result = await removeContactDetailAction({ detailId, contactId });
            return result.ok ? null : result.error;
          },
        })
      }
    >
      {"Remove " + label}
    </button>
  );
}
