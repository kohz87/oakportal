"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { scoreActionError } from "@/lib/score/score-action-error";
import type { ScoreActionState } from "@/lib/score/score-action-state";
import { askScore } from "@/server/score/ask-score";

// Sends a question from the Ask Score window. Score answers with the post_score_reply tool (the answer shows in the window) and in its own app; drafts come back as proposals.
export async function askScoreAction(_previous: ScoreActionState, formData: FormData): Promise<ScoreActionState> {
  try {
    const ctx = await requireCtx();
    const companyId = String(formData.get("companyId") ?? "");
    const result = await askScore(ctx, {
      question: String(formData.get("question") ?? ""),
      pageContext: {
        path: String(formData.get("path") ?? ""),
        title: String(formData.get("title") ?? ""),
        ...(companyId !== "" ? { companyId } : {}),
      },
    });
    return {
      ok: true,
      message: "Asked Score",
      jobId: result.jobId,
      queueId: result.queueId ?? null,
    };
  } catch (err) {
    return scoreActionError(err);
  }
}
