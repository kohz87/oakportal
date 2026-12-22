import { Prisma } from "@/generated/prisma/client";
import { lockSubmissionMeta } from "../lock-submission-meta";

type LockTx = Parameters<typeof lockSubmissionMeta>[0];

export type ResponseLinks = { companyId: string | null; contactId: string | null };

// Reads the response's two links and its metadata under a row lock (SELECT ... FOR UPDATE), so two link changes cannot
// interleave. Call inside a transaction. Returns null when the response is not in this workspace or was deleted.
export async function lockResponseLink(tx: LockTx, workspaceId: string, submissionId: string): Promise<(ResponseLinks & { metadata: unknown }) | null> {
  const rows = await tx.$queryRaw<(ResponseLinks & { metadata: unknown })[]>(
    Prisma.sql`SELECT "companyId", "contactId", "metadata" FROM "FormSubmission" WHERE "id" = ${submissionId} AND "workspaceId" = ${workspaceId} AND "deletedAt" IS NULL FOR UPDATE`,
  );
  return rows[0] ?? null;
}
