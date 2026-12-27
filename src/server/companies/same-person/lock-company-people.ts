import type { ScopedTx } from "@/lib/db/scoped-types";

// Makes whoever links a company's posts and holdings to contacts wait for each other, until the caller's transaction ends (saveSignerContact takes the same lock).
export async function lockCompanyPeople(tx: ScopedTx, workspaceId: string, companyId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"signer-officers:" + workspaceId + ":" + companyId}))`;
}
