"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { scoreActionError } from "@/lib/score/score-action-error";
import type { ScoreActionState } from "@/lib/score/score-action-state";
import { approveAgentProposal } from "@/server/intake/approve-agent-proposal";

// "Approve and send" on the Start here card: the same approval as the intake inbox (intake:approve, a person, an
// applier for the resource), then Home and the inbox refresh.
export async function approveStartHereAction(_previous: ScoreActionState, formData: FormData): Promise<ScoreActionState> {
  try {
    const ctx = await requireCtx();
    await approveAgentProposal(ctx, { proposalId: formData.get("proposalId") });
  } catch (err) {
    return scoreActionError(err);
  }
  revalidatePath("/");
  revalidatePath("/documents/intake");
  revalidatePath("/companies", "layout");
  return { ok: true };
}
