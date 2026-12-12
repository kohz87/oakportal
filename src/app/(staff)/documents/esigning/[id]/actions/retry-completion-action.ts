"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { retryEnvelopeCompletion } from "@/server/esigning/retry-envelope-completion";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";

// Makes the signed files of a completed envelope again, for staff with edit rights, then refreshes the page.
export async function retryCompletionAction(envelopeId: string): Promise<ActionResult> {
  let outcome;
  try {
    outcome = await retryEnvelopeCompletion(await requireCtx(), { envelopeId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateEnvelope(envelopeId);
  if (outcome.outcome === "failed") return { ok: false, error: "The files could not be made: " + outcome.reason, fieldErrors: {} };
  return { ok: true };
}
