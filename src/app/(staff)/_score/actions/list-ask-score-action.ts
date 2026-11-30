"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import type { AskScoreList } from "@/lib/score/ask-score-turn";
import { listAskScoreTurns } from "@/server/score/list-ask-score-turns";

// Loads the person's own Ask Score questions and answers for the window, with the server's time. A failure gives null, not
// an empty list, so the window keeps the questions it already shows and counts the failure (it backs off, then says so).
export async function listAskScoreAction(): Promise<AskScoreList | null> {
  try {
    const turns = await listAskScoreTurns(await requireCtx());
    return { turns, now: new Date() };
  } catch (err) {
    logUnexpectedError("Ask Score list failed", err);
    return null;
  }
}
