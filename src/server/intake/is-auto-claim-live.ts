import { databaseNow } from "@/lib/db/database-now";
import type { ScopedTx } from "@/lib/db/scoped-types";

// True while the step that claimed fields of an intake item holds its claim: it is processing and its lease has not run out by the
// database clock. A person's action and the step itself (holdStepClaim) both ask this, so "held" and "live" are one thing.
export async function isAutoClaimLive(tx: ScopedTx, claim: { stepRunId: string }): Promise<boolean> {
  const now = await databaseNow(tx);
  const running = await tx.automationStepRun.findFirst({
    where: { id: claim.stepRunId, status: "PROCESSING", leaseExpiresAt: { gt: now } },
    select: { id: true },
  });
  return running !== null;
}
