import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { AutomationActionOutput } from "../actions/action-adapter";
import { laterOfNow } from "./later-of-now";
import { refreshRunStatus } from "./refresh-run-status";

export interface StepRunHandle {
  id: string;
  runId: string;
}

// Records a step that worked, with what it made. Only the holder of the claim may write (the claimToken), and the run status follows.
// Returns "lost" when the claim was taken over; the effect is still safe to repeat, as every effect id is deterministic.
export async function recordStepSuccess(ctx: Ctx, step: StepRunHandle, claimToken: string, output: AutomationActionOutput, now: Date): Promise<"succeeded" | "lost"> {
  // The pass read its clock before this step ran, so the finish is timed from the present.
  const at = laterOfNow(now);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const done = await tx.automationStepRun.updateMany({
      where: { id: step.id, claimToken, status: "PROCESSING" },
      data: {
        status: "SUCCEEDED",
        outputKind: output.outputKind,
        outputRef: output.outputRef,
        finishedAt: at,
        claimToken: null,
        leaseExpiresAt: null,
        lastErrorCode: null,
        lastError: null,
        needsInput: null,
      },
    });
    if (done.count !== 1) return "lost" as const;
    await refreshRunStatus(tx, step.runId, at);
    return "succeeded" as const;
  });
}
