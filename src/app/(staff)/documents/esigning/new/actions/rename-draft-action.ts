"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { updateEnvelopeDraft } from "@/server/esigning/update-envelope-draft";
import { draftTitleSchema } from "../_lib/wizard-schemas";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Renames a draft envelope. Only a draft can be renamed, and the service checks the update permission.
export async function renameDraftAction(input: unknown): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(draftTitleSchema, input);
    await updateEnvelopeDraft(ctx, parsed);
    revalidatePath("/documents/esigning");
    revalidatePath("/documents/esigning/" + parsed.envelopeId);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
