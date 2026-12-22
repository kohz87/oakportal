import { writeAudit } from "@/lib/audit/write-audit";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logger } from "@/lib/log/logger";
import { settleClaimsOfStep } from "@/server/intake/settle-claims-of-step";
import { writeGivenUpAiReview } from "../actions/ai-review/write-given-up-ai-review";
import { laterOfNow } from "./later-of-now";
import { refreshRunStatus } from "./refresh-run-status";

export interface HeldStep {
  id: string;
  runId: string;
  claimToken: string | null;
}

// Sends a held step to Needs attention with a plain message, writes the AUTOMATION_STEP_FAILED audit entry, and refreshes the run.
// An AI review step that gives up also leaves a failed review on the response. Only the holder of the claim may do it. Returns "lost" when the claim changed.
export async function markStepNeedsAttention(ctx: Ctx, step: HeldStep, message: string, code: string, now: Date): Promise<"done" | "lost"> {
  const at = laterOfNow(now);
  const close = (withReview: boolean) =>
    getScopedDb(ctx).$transaction(async (tx) => {
      const done = await tx.automationStepRun.updateMany({
        where: { id: step.id, claimToken: step.claimToken, status: "PROCESSING" },
        data: { status: "NEEDS_ATTENTION", lastErrorCode: code, lastError: message, claimToken: null, leaseExpiresAt: null, finishedAt: at },
      });
      if (done.count !== 1) return "lost" as const;
      const run = await tx.automationRun.findFirst({ where: { id: step.runId }, select: { automationId: true } });
      const automation = run ? await tx.automation.findFirst({ where: { id: run.automationId }, select: { name: true, ownerUserId: true } }) : null;
      await writeAudit(tx, ctx, {
        action: "AUTOMATION_STEP_FAILED",
        resource: "automations",
        resourceId: step.runId,
        summary: "An automation step needs a person: " + message,
        after: { stepRunId: step.id, code, runId: step.runId, automationId: run?.automationId ?? null, ownerUserId: automation?.ownerUserId ?? null },
      });
      await refreshRunStatus(tx, step.runId, at);
      if (withReview) {
        // The failed review is audited under the automation's own name, as its other writes are.
        const reviewCtx = automation === null ? ctx : makeSystemCtx(ctx.workspaceId, 'Automation "' + automation.name + '"', []);
        await writeGivenUpAiReview(tx, reviewCtx, step.id, message);
      }
      return "done" as const;
    });
  const closed = async (withReview: boolean) => {
    const outcome = await close(withReview);
    if (outcome === "done") await settleClaimsOfStep(ctx, step.id);
    return outcome;
  };
  try {
    return await closed(true);
  } catch (err) {
    // A review that cannot be written must not leave the step open for good: close it without one.
    logger.warn("Could not record a failed AI review", { stepRunId: step.id, error: err instanceof Error ? err.name : "error" });
    return closed(false);
  }
}
