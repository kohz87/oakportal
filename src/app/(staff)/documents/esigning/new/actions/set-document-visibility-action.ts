"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { setEnvelopeDocumentVisibility } from "@/server/esigning/set-envelope-document-visibility";
import { documentVisibilitySchema } from "../_lib/wizard-schemas";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Saves who gets the signed copy of one document in a draft envelope.
export async function setDocumentVisibilityAction(input: unknown): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(documentVisibilitySchema, input);
    await setEnvelopeDocumentVisibility(ctx, parsed);
    revalidatePath("/documents/esigning");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
