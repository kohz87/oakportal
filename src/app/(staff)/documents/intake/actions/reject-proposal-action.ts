"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { rejectProposal } from "@/server/intake/reject-proposal";
import { revalidateIntake } from "../_lib/revalidate-intake";
import { toIntakeActionResult, type IntakeActionResult } from "../_lib/intake-action-result";

// Reject all, or Reject on an agent item. Nothing changes on the record.
export async function rejectProposalAction(proposalId: string): Promise<IntakeActionResult> {
  try {
    const ctx = await requireCtx();
    await rejectProposal(ctx, { proposalId });
  } catch (err) {
    return toIntakeActionResult(err);
  }
  revalidateIntake();
  return { ok: true };
}
