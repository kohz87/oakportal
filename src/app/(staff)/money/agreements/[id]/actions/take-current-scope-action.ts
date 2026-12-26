"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { revalidateAgreement } from "@/app/(staff)/money/agreements/_lib/revalidate-agreement";
import { takeCurrentScope } from "@/server/agreements/take-current-scope";

// Puts the wording Setup has now on a service whose agreed scope of work cannot be printed.
export async function takeCurrentScopeAction(input: { agreementId: string; itemId: string; seenVersion: number }): Promise<ActionResult> {
  try {
    await takeCurrentScope(await requireCtx(), input);
  } catch (err) {
    return mapActionError(err);
  }
  revalidateAgreement(input.agreementId);
  return { ok: true };
}
