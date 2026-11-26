"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { acceptAllFields } from "@/server/intake/accept-all-fields";
import { revalidateIntake } from "../_lib/revalidate-intake";
import { toIntakeActionResult, type IntakeActionResult } from "../_lib/intake-action-result";

export async function acceptAllAction(proposalId: string): Promise<IntakeActionResult> {
  try {
    const ctx = await requireCtx();
    await acceptAllFields(ctx, { proposalId });
  } catch (err) {
    return toIntakeActionResult(err);
  }
  revalidateIntake();
  return { ok: true };
}
