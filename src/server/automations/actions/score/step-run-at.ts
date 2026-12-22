import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The step of one run at one stored position (0-based), read for what it made. Null when there is no such step.
export async function stepRunAt(ctx: Ctx, runId: string, position: number) {
  return getScopedDb(ctx).automationStepRun.findFirst({
    where: { runId, position },
    select: { actionType: true, status: true, outputKind: true, outputRef: true },
  });
}
