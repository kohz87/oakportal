"use client";

import { endSentence } from "@/lib/labels/end-sentence";
import { useMenuConfirm } from "../../_shared/use-menu-confirm";
import { unlinkContactAction } from "../actions/unlink-contact-action";

export interface UnlinkCompanyButtonProps {
  contactId: string;
  companyId: string;
  relationship: string;
  /** The company's name, so the menu item reads "Unlink Kopi Lane Holdings (Director)". */
  name: string;
}

// Ends one role only (an item in the companies card's More menu); other roles the contact holds at the company are kept.
// The menu closes and a confirmation asks first.
export function UnlinkCompanyButton({ contactId, companyId, relationship, name }: UnlinkCompanyButtonProps) {
  const { ask } = useMenuConfirm();
  const text = name + (relationship ? " (" + relationship + ")" : "");
  return (
    <button
      type="button"
      onClick={() =>
        ask({
          title: "Unlink this company?",
          body: <p>{endSentence("This contact is no longer linked to " + text) + " Any other roles they hold at the company stay. The change is kept in the audit history."}</p>,
          confirmLabel: "Unlink",
          successToast: "Link ended",
          run: async () => {
            const result = await unlinkContactAction({ contactId, companyId, relationship });
            return result.ok ? null : result.error;
          },
        })
      }
    >
      {"Unlink " + text}
    </button>
  );
}
