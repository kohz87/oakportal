import type { Ctx } from "@/lib/ctx/types";
import type { ScoreActionState } from "@/lib/score/score-action-state";
import { deliverAskScore } from "./deliver-ask-score";
import { prepareAskScore } from "./prepare-ask-score";

export type AskScoreResult = Pick<ScoreActionState, "jobId" | "queueId"> & { status: "SENT" | "QUEUED" };

// Saves a question, then sends it to Score through the ASK_SCORE trigger and waits for the answer to the call. The answer to
// the question itself comes back with the post_score_reply tool; drafts come back as proposals. A failed send throws and
// leaves the saved question marked as not sent. (The window saves first and sends after its reply: askScoreAction.)
export async function askScore(ctx: Ctx, input: unknown): Promise<AskScoreResult> {
  return deliverAskScore(ctx, await prepareAskScore(ctx, input));
}
