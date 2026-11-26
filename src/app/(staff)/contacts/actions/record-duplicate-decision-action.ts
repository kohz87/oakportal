"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { recordDuplicateDecision } from "@/server/contacts/record-duplicate-decision";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult, ActionState } from "../../_shared/action-result";

// Records "Not the same person" for the pair. The decision keeps the fingerprints of both records,
// so the pair comes back on the duplicates list if either record changes later.
export async function recordDuplicateDecisionAction(_state: ActionState, formData: FormData): Promise<ActionResult> {
  const contactId = String(formData.get("contactId") ?? "");
  try {
    const ctx = await requireCtx();
    await recordDuplicateDecision(ctx, {
      leftContactId: contactId,
      rightContactId: String(formData.get("candidateId") ?? ""),
      decision: "NOT_DUPLICATE",
      reason: String(formData.get("reason") ?? "").trim(),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/contacts/" + contactId);
  return { ok: true };
}
