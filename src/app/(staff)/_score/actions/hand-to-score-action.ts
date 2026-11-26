"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { scoreActionError } from "@/lib/score/score-action-error";
import type { ScoreActionState } from "@/lib/score/score-action-state";
import { handToScore } from "@/server/score/hand-to-score";

// Hands one record to Score. The job id (or queue id) comes back so the button can show it.
export async function handToScoreAction(_previous: ScoreActionState, formData: FormData): Promise<ScoreActionState> {
  try {
    const ctx = await requireCtx();
    const result = await handToScore(ctx, {
      kind: formData.get("kind"),
      resource: formData.get("resource"),
      resourceId: formData.get("resourceId") || null,
    });
    if (result.status === "QUEUED") {
      return { ok: true, message: "Queued in Score", queueId: result.queueId ?? null, jobId: null };
    }
    return { ok: true, message: "Sent to Score", jobId: result.jobId, queueId: null };
  } catch (err) {
    return scoreActionError(err);
  }
}
