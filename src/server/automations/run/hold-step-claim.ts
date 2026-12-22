import { databaseNow } from "@/lib/db/database-now";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { isAutoClaimLive } from "@/server/intake/is-auto-claim-live";
import { AUTOMATION_LEASE_MS } from "./automation-run-constants";

// The claim one try of a step holds: the step row and the token that proves it.
export interface StepClaim {
  stepRunId: string;
  claimToken: string;
}

// Inside the caller's transaction, checks that this try still holds its step, and renews the lease. A write made after slow work
// (a read, an AI call, an applier) runs in a transaction that starts with this, so a step closed, taken over or out of lease meanwhile
// writes nothing. A lease that ran out is not renewed: a person may already have acted on it as stopped.
export async function holdStepClaim(tx: ScopedTx, claim: StepClaim): Promise<void> {
  // A write that changes nothing and takes the row lock, so the lease is read and renewed on a row nobody else can change.
  const held = await tx.automationStepRun.updateMany({
    where: { id: claim.stepRunId, claimToken: claim.claimToken, status: "PROCESSING" },
    data: { claimToken: claim.claimToken },
  });
  if (held.count !== 1 || !(await isAutoClaimLive(tx, claim))) throw new ConflictError("This step is no longer held, so nothing was written.");
  await tx.automationStepRun.updateMany({ where: { id: claim.stepRunId }, data: { leaseExpiresAt: new Date((await databaseNow(tx)).getTime() + AUTOMATION_LEASE_MS) } });
}
