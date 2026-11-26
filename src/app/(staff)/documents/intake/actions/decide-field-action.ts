"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { decideProposalField } from "@/server/intake/decide-proposal-field";
import { revalidateIntake } from "../_lib/revalidate-intake";
import { toIntakeActionResult, type IntakeActionResult } from "../_lib/intake-action-result";

// Accepts or rejects one field. Nothing on the record changes until the item is applied.
export async function decideFieldAction(fieldId: string, decision: "ACCEPTED" | "REJECTED"): Promise<IntakeActionResult> {
  try {
    const ctx = await requireCtx();
    await decideProposalField(ctx, { fieldId, decision });
  } catch (err) {
    return toIntakeActionResult(err);
  }
  revalidateIntake();
  return { ok: true };
}
