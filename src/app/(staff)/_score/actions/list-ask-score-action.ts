"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { listAskScoreTurns } from "@/server/score/list-ask-score-turns";

// Loads the person's own Ask Score questions and answers for the window. A failure gives null, not an empty list, so the
// window keeps the questions it already shows and says the load failed; Refresh tries again.
export async function listAskScoreAction(): Promise<AskScoreTurn[] | null> {
  try {
    return await listAskScoreTurns(await requireCtx());
  } catch (err) {
    logUnexpectedError("Ask Score list failed", err);
    return null;
  }
}
