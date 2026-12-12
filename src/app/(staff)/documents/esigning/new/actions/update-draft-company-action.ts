"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { updateEnvelopeDraft } from "@/server/esigning/update-envelope-draft";
import { draftCompanySchema } from "../_lib/wizard-schemas";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Changes the company of a draft envelope (or clears it for ad hoc signing).
export async function updateDraftCompanyAction(input: unknown): Promise<ActionResult<{ clearedRecipientIds: string[] }>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(draftCompanySchema, input);
    const { clearedRecipientIds } = await updateEnvelopeDraft(ctx, parsed);
    revalidatePath("/documents/esigning");
    return { ok: true, clearedRecipientIds };
  } catch (err) {
    return mapActionError(err);
  }
}
