"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { revealResponseIdNumbers, type RevealedAnswer } from "@/server/forms/reveal-response-id-numbers";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";

// Returns the unmasked ID numbers of one response. The service checks the permission and writes the VIEW audit entry on every call, so this runs only on a click.
export async function revealResponseIdNumbersAction(formId: string, submissionId: string, reason: string): Promise<ActionResult<{ answers: RevealedAnswer[] }>> {
  try {
    const ctx = await requireCtx();
    return { ok: true, answers: await revealResponseIdNumbers(ctx, { formId, submissionId, reason }) };
  } catch (err) {
    return mapActionError(err);
  }
}
