"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { removeEnvelopeDocument } from "@/server/esigning/remove-envelope-document";
import { removeDocumentSchema } from "../_lib/wizard-schemas";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Takes a document out of a draft envelope.
export async function removeDocumentAction(input: unknown): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(removeDocumentSchema, input);
    await removeEnvelopeDocument(ctx, parsed);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
