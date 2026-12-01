"use server";

import { after } from "next/server";
import { requireCtx } from "@/lib/auth/require-ctx";
import { logger } from "@/lib/log/logger";
import { scoreActionError } from "@/lib/score/score-action-error";
import type { ScoreActionState } from "@/lib/score/score-action-state";
import { deliverAskScore } from "@/server/score/deliver-ask-score";
import { prepareAskScore } from "@/server/score/prepare-ask-score";

// Saves a question from the Ask Score window and returns at once; the call to Score runs after the reply. Server actions run
// one at a time, so a call that hung inside the action would hold up every reload of the window (and page changes) behind it.
// The window shows the question as "Sending…" and then as sent, or as not sent with a Retry (it reads the row). Score answers
// with the post_score_reply tool (the answer shows in the window) and in its own app; drafts come back as proposals.
export async function askScoreAction(_previous: ScoreActionState, formData: FormData): Promise<ScoreActionState> {
  try {
    const ctx = await requireCtx();
    const companyId = String(formData.get("companyId") ?? "");
    const retryId = String(formData.get("retryId") ?? "");
    const prepared = await prepareAskScore(ctx, {
      question: String(formData.get("question") ?? ""),
      ...(retryId !== "" ? { retryId } : {}),
      pageContext: {
        path: String(formData.get("path") ?? ""),
        title: String(formData.get("title") ?? ""),
        ...(companyId !== "" ? { companyId } : {}),
      },
    });
    after(async () => {
      try {
        await deliverAskScore(ctx, prepared);
      } catch (err) {
        logger.warn("Ask Score question was not sent", { questionId: prepared.questionId, error: err instanceof Error ? err.message : String(err) });
      }
    });
    return { ok: true, message: "Asked Score" };
  } catch (err) {
    return scoreActionError(err);
  }
}
