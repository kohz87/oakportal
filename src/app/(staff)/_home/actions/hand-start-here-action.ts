"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { scoreActionError } from "@/lib/score/score-action-error";
import type { ScoreActionState } from "@/lib/score/score-action-state";
import { handToScore } from "@/server/score/hand-to-score";

// "Let Score prepare it" on the Start here card: hands the record to Score, then refreshes Home so the card moves to
// "Score is preparing". handToScore checks the trigger, the permissions and that the caller is a person.
export async function handStartHereAction(_previous: ScoreActionState, formData: FormData): Promise<ScoreActionState> {
  try {
    const ctx = await requireCtx();
    await handToScore(ctx, {
      kind: formData.get("kind"),
      resource: formData.get("resource"),
      resourceId: formData.get("resourceId") || null,
    });
  } catch (err) {
    return scoreActionError(err);
  }
  revalidatePath("/");
  return { ok: true };
}
