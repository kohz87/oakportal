import type { AutomationStepRun } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { laterOfNow } from "./later-of-now";
import type { StepOutcome } from "./step-outcome";
import { stepBackoffMs } from "./step-backoff-ms";

// A step that is not to run now (a paused automation, or the job's time is used up) keeps waiting: the claim is given back without using a try, and the step is looked at again after a minute.
export async function releaseStep(ctx: Ctx, step: AutomationStepRun, claimToken: string, now: Date): Promise<StepOutcome> {
  const released = await getScopedDb(ctx).automationStepRun.updateMany({
    where: { id: step.id, claimToken, status: "PROCESSING" },
    data: { status: "PENDING", claimToken: null, leaseExpiresAt: null, startedAt: null, attempts: { decrement: 1 }, availableAt: new Date(laterOfNow(now).getTime() + stepBackoffMs(1)) },
  });
  return released.count === 1 ? "waiting" : "lost";
}
