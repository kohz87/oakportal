"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { linkContactToCompany } from "@/server/contacts/link-contact-to-company";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult, ActionState } from "../../_shared/action-result";

export async function linkContactAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const contactId = String(formData.get("contactId") ?? "");
  const companyId = String(formData.get("companyId") ?? "");
  try {
    const ctx = await requireCtx();
    await linkContactToCompany(ctx, {
      contactId,
      companyId,
      relationship: String(formData.get("relationship") ?? "").trim(),
      isPrimary: formData.get("isPrimary") === "on",
      isPoc: formData.get("isPoc") === "on",
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/contacts/" + contactId);
  revalidatePath("/companies/" + companyId);
  return { ok: true };
}
