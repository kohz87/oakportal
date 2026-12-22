import { randomUUID } from "node:crypto";
import type { AutomationStepRun } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { databaseNow } from "@/lib/db/database-now";
import { getScopedDb } from "@/lib/db/scoped";
import { STEP_BATCH_SIZE } from "./automation-run-constants";
import { closeDismissedRunSteps } from "./close-dismissed-run-steps";
import { findDueStepIds } from "./find-due-step-ids";
import { sendWornOutStepsToAttention } from "./send-worn-out-steps-to-attention";
import { isTakeableStep } from "./is-takeable-step";
import { stepClaimFields } from "./step-claim-fields";
import { takeableStepWhere } from "./takeable-step-where";

// Takes up to `limit` step runs whose earlier steps in the same run have all succeeded. Earlier steps only ever move towards success, so the
// check (made before the claim) cannot go stale in a harmful way. The claim is one conditional update, read back by its token.
export async function claimStepRuns(ctx: Ctx, now: Date, limit: number = STEP_BATCH_SIZE): Promise<AutomationStepRun[]> {
  const scoped = getScopedDb(ctx);
  await closeDismissedRunSteps(ctx, now);
  await sendWornOutStepsToAttention(ctx, now);
  const due = await findDueStepIds(ctx, now, limit);
  const claimed: AutomationStepRun[] = [];
  for (const candidate of due) {
    if (!isTakeableStep(candidate, now)) continue;
    const claimToken = randomUUID();
    const taken = await scoped.automationStepRun.updateMany({
      where: { id: candidate.id, ...takeableStepWhere(now) },
      data: { ...stepClaimFields(await databaseNow(scoped), claimToken), attempts: { increment: 1 } },
    });
    if (taken.count !== 1) continue;
    const row = await scoped.automationStepRun.findFirst({ where: { id: candidate.id, claimToken } });
    if (row) claimed.push(row);
  }
  return claimed;
}
