import type { ScopedTx } from "@/lib/db/scoped-types";

// Queues the saves and turn-ons of one form's automations until the transaction ends, so the one-review rule holds. It is an advisory lock that only
// they take: no row is locked, so a response being submitted (which updates the form's row) never waits for it.
export async function lockFormAutomations(tx: ScopedTx, workspaceId: string, formId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"automation-form:" + workspaceId + ":" + formId}))`;
}
