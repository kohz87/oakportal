"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { revalidateIntake } from "../_lib/revalidate-intake";
import { toIntakeActionResult, type IntakeActionResult } from "../_lib/intake-action-result";

// Accepts the changes the page showed and applies them in one step. A failure for a single change comes back as a message;
// when nothing could be applied, nothing stays accepted.
export async function acceptAndApplyAction(proposalId: string, fieldIds: string[]): Promise<IntakeActionResult> {
  try {
    const ctx = await requireCtx();
    const result = await acceptAndApplyProposal(ctx, { proposalId, fieldIds });
    revalidateIntake();
    return { ok: true, message: result.failures.length ? result.failures.join(" ") : undefined };
  } catch (err) {
    revalidateIntake();
    return toIntakeActionResult(err);
  }
}
