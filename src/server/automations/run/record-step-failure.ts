import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { STEP_MAX_ATTEMPTS } from "./automation-run-constants";
import type { StepErrorInfo } from "./classify-step-error";
import { laterOfNow } from "./later-of-now";
import { markStepNeedsAttention, type HeldStep } from "./mark-step-needs-attention";
import { stepFailureOutcome } from "./step-failure-outcome";

// Records a failed try: a permanent error, or the last allowed try, sends the step to Needs attention (with an audit entry). Anything else waits
// for its backoff. Only the holder of the claim may write. Returns what happened.
export async function recordStepFailure(ctx: Ctx, step: HeldStep & { attempts: number }, claimToken: string, info: StepErrorInfo, now: Date): Promise<"retry" | "attention" | "lost"> {
  const outcome = stepFailureOutcome({ attempts: step.attempts, permanent: info.permanent, now: laterOfNow(now) });
  if (outcome.status === "NEEDS_ATTENTION") {
    // A retryable error's text promises another try, which is no longer true once the tries are used up.
    const message = info.permanent ? info.message : "Tried " + STEP_MAX_ATTEMPTS + " times without success. Check the run, then retry it.";
    return (await markStepNeedsAttention(ctx, { ...step, claimToken }, message, info.code, now)) === "done" ? "attention" : "lost";
  }
  const done = await getScopedDb(ctx).automationStepRun.updateMany({
    where: { id: step.id, claimToken, status: "PROCESSING" },
    data: { status: "FAILED_RETRYABLE", availableAt: outcome.availableAt, lastErrorCode: info.code, lastError: info.message, claimToken: null, leaseExpiresAt: null },
  });
  return done.count === 1 ? "retry" : "lost";
}
