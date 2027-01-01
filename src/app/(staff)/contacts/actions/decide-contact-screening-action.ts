"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { decideContactScreening } from "@/server/contacts/screening/decide-contact-screening";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { mapActionError } from "../../_shared/map-action-error";

export async function decideContactScreeningAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const text = (name: string) => String(formData.get(name) ?? "");
  try {
    const { contactId } = await decideContactScreening(await requireCtx(), { screeningId: text("screeningId"), decision: text("decision"), note: text("note") });
    revalidatePath("/contacts/" + contactId);
  } catch (err) {
    return mapActionError(err);
  }
  return { ok: true };
}
