"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { scoreActionError } from "@/lib/score/score-action-error";
import type { ScoreActionState } from "@/lib/score/score-action-state";
import { clearAskScore } from "@/server/score/clear-ask-score";

// Clear in the Ask Score window: hides the person's own questions from the window. They stay under Earlier questions.
export async function clearAskScoreAction(): Promise<ScoreActionState> {
  try {
    const { cleared } = await clearAskScore(await requireCtx());
    return { ok: true, message: cleared === 1 ? "Cleared 1 question" : "Cleared " + cleared + " questions" };
  } catch (err) {
    return scoreActionError(err);
  }
}
