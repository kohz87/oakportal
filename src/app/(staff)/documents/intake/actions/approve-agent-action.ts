"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { approveAgentProposal } from "@/server/intake/approve-agent-proposal";
import { revalidateIntake } from "../_lib/revalidate-intake";
import { toIntakeActionResult, type IntakeActionResult } from "../_lib/intake-action-result";

// Approves an agent item that has an applier; the approving person is recorded and the change is applied.
export async function approveAgentAction(proposalId: string): Promise<IntakeActionResult> {
  try {
    const ctx = await requireCtx();
    await approveAgentProposal(ctx, { proposalId });
  } catch (err) {
    return toIntakeActionResult(err);
  }
  revalidateIntake();
  return { ok: true };
}
