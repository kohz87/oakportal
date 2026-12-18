"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { acceptAndApplyProposal } from "@/server/intake/accept-and-apply-proposal";
import { loadCreatedCompany } from "@/server/intake/load-created-company";
import { revalidateIntake } from "../_lib/revalidate-intake";
import { toIntakeActionResult, type IntakeActionResult } from "../_lib/intake-action-result";

// Accepts the changes the page showed and applies them in one step. A failure for a single change comes back as a message;
// when nothing could be applied, nothing stays accepted.
export async function acceptAndApplyAction(proposalId: string, fieldIds: string[]): Promise<IntakeActionResult> {
  try {
    const ctx = await requireCtx();
    const result = await acceptAndApplyProposal(ctx, { proposalId, fieldIds });
    const created = await loadCreatedCompany(ctx, proposalId).catch(() => null);
    const notes = [...result.failures];
    if (created && !created.filed) notes.push("Company created. The BizFile could not be filed under it; file it from the document vault.");
    revalidateIntake();
    return { ok: true, message: notes.length ? notes.join(" ") : undefined, companyId: created?.companyId };
  } catch (err) {
    revalidateIntake();
    return toIntakeActionResult(err);
  }
}
