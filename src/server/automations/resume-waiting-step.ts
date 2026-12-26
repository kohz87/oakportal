import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ConflictError } from "@/lib/errors";
import type { loadWaitingStep } from "./load-waiting-step";
import { laterOfNow } from "./run/later-of-now";
import { refreshRunStatus } from "./run/refresh-run-status";

// Writes the changed definition into the run and puts the step back in the queue, under the person's name; refused when the step has changed since loadWaitingStep read it.
export async function resumeWaitingStep(ctx: Ctx, { step, run, automation, definition }: Awaited<ReturnType<typeof loadWaitingStep>>, choice: { action: string; name: string; after: Record<string, string> }): Promise<{ id: string }> {
  return getScopedDb(ctx).$transaction(async (tx) => {
    const at = laterOfNow(new Date());
    const done = await tx.automationStepRun.updateMany({
      where: { id: step.id, status: "NEEDS_ATTENTION", needsInput: step.needsInput },
      data: {
        status: "PENDING",
        attempts: 0,
        claimToken: null,
        leaseExpiresAt: null,
        startedAt: null,
        finishedAt: null,
        availableAt: at,
        lastErrorCode: null,
        lastError: null,
        needsInput: null,
        resolvedById: ctx.userId,
        resolvedAt: at,
      },
    });
    if (done.count !== 1) throw new ConflictError("This step changed while you were choosing. Reload and try again.");
    await tx.automationRun.updateMany({ where: { id: run.id }, data: { definition: toInputJson(definition) } });
    await refreshRunStatus(tx, run.id, at);
    await writeAudit(tx, ctx, {
      action: choice.action,
      resource: "automations",
      resourceId: run.id,
      summary: "Chose " + choice.name + " for a step in automation " + automation.name,
      after: { stepRunId: step.id, runId: run.id, automationId: automation.id, position: step.position, ...choice.after },
    });
    return { id: step.id };
  });
}
