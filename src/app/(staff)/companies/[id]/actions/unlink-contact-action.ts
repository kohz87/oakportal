"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { unlinkContactFromCompany } from "@/server/contacts/unlink-contact-from-company";
import type { ActionResult } from "../../../_shared/action-result";
import { formText } from "../../../_shared/form-text";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Ends one role of a contact at the company. The link row is kept.
export async function unlinkContactAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = formText(formData, "companyId") ?? "";
  try {
    const ctx = await requireCtx();
    await unlinkContactFromCompany(ctx, {
      companyId,
      contactId: formText(formData, "contactId"),
      relationship: formText(formData, "relationship"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
