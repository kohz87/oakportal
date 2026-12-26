"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { revalidateAgreement } from "@/app/(staff)/money/agreements/_lib/revalidate-agreement";
import { returnToAgreedScope } from "@/server/agreements/return-to-agreed-scope";

// Puts the agreed scope of work back on a service, once it can be printed again.
export async function returnToAgreedScopeAction(input: { agreementId: string; itemId: string }): Promise<ActionResult> {
  try {
    await returnToAgreedScope(await requireCtx(), input);
  } catch (err) {
    return mapActionError(err);
  }
  revalidateAgreement(input.agreementId);
  return { ok: true };
}
