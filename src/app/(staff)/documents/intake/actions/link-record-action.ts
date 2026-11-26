"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { linkProposalRecord } from "@/server/intake/link-proposal-record";
import { revalidateIntake } from "../_lib/revalidate-intake";
import { toIntakeActionResult, type IntakeActionResult } from "../_lib/intake-action-result";

// Links an intake item to a company and/or contact. An omitted key keeps that link; null clears it. Nothing on the record changes.
export async function linkRecordAction(
  proposalId: string,
  link: { companyId?: string | null; contactId?: string | null },
): Promise<IntakeActionResult> {
  try {
    const ctx = await requireCtx();
    await linkProposalRecord(ctx, { proposalId, ...link });
  } catch (err) {
    return toIntakeActionResult(err);
  }
  revalidateIntake();
  return { ok: true };
}
