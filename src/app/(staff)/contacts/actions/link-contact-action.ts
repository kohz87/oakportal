"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { linkContactToCompany } from "@/server/contacts/link-contact-to-company";
import { actionErrorOf } from "./action-error";
import type { ActionResult, FormState } from "./action-result";

export async function linkContactAction(_state: FormState, formData: FormData): Promise<ActionResult> {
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
    return actionErrorOf(err);
  }
  revalidatePath("/contacts/" + contactId);
  revalidatePath("/companies/" + companyId);
  return { ok: true };
}
