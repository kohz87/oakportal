import type { ScopedTx } from "@/lib/db/scoped-types";

// Queues the billing runs and "Review again" of one workspace until the transaction ends, so that two at the same moment cannot each bill one filing for
// a different service. An advisory lock only they take. Call it first: what is read after it includes what the one before wrote.
export async function lockPostpaidBilling(tx: ScopedTx, workspaceId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"billing-postpaid:" + workspaceId}))`;
}
