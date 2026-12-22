import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { assertNotAgent } from "@/lib/permissions/assert-not-agent";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { laterOfNow } from "./run/later-of-now";
import { dismissStepSchema } from "./schemas";

// Dismisses a step that needs attention, with a note (DECISIONS 18). The step and every other step not yet done (the later ones; after a restore,
// any that also need attention) are DISMISSED, and the run is DISMISSED, so nothing else runs for it. A step a worker holds at that moment is not touched. The note is kept on the step and in the audit entry. Retry is the way to carry on instead.
export async function dismissStepRun(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  assertNotAgent(ctx, "Steps can only be dismissed by a person.");
  const { stepRunId, note } = parseOrThrow(dismissStepSchema, input);
  await requirePermission(ctx, "automations", "approve");
  const scoped = getScopedDb(ctx);
  const step = await scoped.automationStepRun.findFirst({ where: { id: stepRunId } });
  if (!step) throw new NotFoundError("That step no longer exists.");
  if (step.status !== "NEEDS_ATTENTION") throw new ConflictError("Only a step that needs attention can be dismissed.");
  return scoped.$transaction(async (tx) => {
    const at = laterOfNow(new Date());
    const done = await tx.automationStepRun.updateMany({
      where: { id: stepRunId, status: "NEEDS_ATTENTION" },
      data: { status: "DISMISSED", resolvedById: ctx.userId, resolvedAt: at, resolutionNote: note, finishedAt: at, claimToken: null, leaseExpiresAt: null },
    });
    if (done.count !== 1) throw new ConflictError("This step changed while you were dismissing it. Reload and try again.");
    // A step another worker holds is left to it; if that worker is gone, the step is closed once its lease ends (closeDismissedRunSteps).
    const later = await tx.automationStepRun.updateMany({
      where: {
        runId: step.runId,
        id: { not: stepRunId },
        OR: [{ status: { in: ["PENDING", "FAILED_RETRYABLE", "NEEDS_ATTENTION"] } }, { status: "PROCESSING", leaseExpiresAt: { lt: at } }],
      },
      data: { status: "DISMISSED", finishedAt: at, claimToken: null, leaseExpiresAt: null },
    });
    const run = await tx.automationRun.findFirst({ where: { id: step.runId }, select: { id: true, automationId: true } });
    await tx.automationRun.updateMany({
      where: { id: step.runId, status: { in: ["RUNNING", "NEEDS_ATTENTION"] } },
      data: { status: "DISMISSED", finishedAt: at },
    });
    await writeAudit(tx, ctx, {
      action: "AUTOMATION_STEP_DISMISSED",
      resource: "automations",
      resourceId: step.runId,
      summary: "A step was dismissed with a note, and the run was closed",
      after: { stepRunId, runId: step.runId, automationId: run?.automationId ?? null, position: step.position, note: maskIdText(note), otherStepsDismissed: later.count },
    });
    return { id: stepRunId };
  });
}
