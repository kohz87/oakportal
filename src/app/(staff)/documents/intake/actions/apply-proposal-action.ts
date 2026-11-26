"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { applyProposal } from "@/server/intake/apply-proposal";
import { revalidateIntake } from "../_lib/revalidate-intake";
import { toIntakeActionResult, type IntakeActionResult } from "../_lib/intake-action-result";

// Applies the accepted changes. Failures for single changes come back as a message; the others are still saved.
export async function applyProposalAction(proposalId: string): Promise<IntakeActionResult> {
  try {
    const ctx = await requireCtx();
    const result = await applyProposal(ctx, { proposalId });
    revalidateIntake();
    if (result.outcome === "REJECTED") return { ok: true, message: "Nothing was accepted, so nothing changed." };
    return { ok: true, message: result.failures.length ? result.failures.join(" ") : undefined };
  } catch (err) {
    revalidateIntake();
    return toIntakeActionResult(err);
  }
}
