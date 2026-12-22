import type { ScopedTx } from "@/lib/db/scoped-types";
import { runStatusFromSteps } from "./run-status-from-steps";

// Sets a run's status from its steps (see runStatusFromSteps). Called inside the transaction that changed a step.
export async function refreshRunStatus(tx: ScopedTx, runId: string, now: Date): Promise<void> {
  const steps = await tx.automationStepRun.findMany({ where: { runId }, select: { status: true } });
  const outcome = runStatusFromSteps(steps.map((step) => step.status));
  await tx.automationRun.updateMany({
    where: { id: runId, status: { in: ["RUNNING", "NEEDS_ATTENTION"] } },
    data: { status: outcome, finishedAt: outcome === "RUNNING" ? null : now },
  });
}
