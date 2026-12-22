import type { ScopedTx } from "@/lib/db/scoped-types";

// Queues the requests for another AI review of one response (Retry and Re-run) until the transaction ends, so the second one sees
// what the first asked for. Call first in the transaction, before looking for a review that is already on the way.
export async function lockResponseForReview(tx: ScopedTx, workspaceId: string, submissionId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"automation-review:" + workspaceId + ":" + submissionId}))`;
}
