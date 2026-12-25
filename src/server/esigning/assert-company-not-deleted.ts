import { Prisma } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { COMPANY_DELETED_MESSAGE } from "./find-send-problems";

// Stops a send for a deleted company, and holds the company's row until the transaction ends: softDeleteCompany locks the same row before it looks for sent
// envelopes, so whichever of the two comes second sees the first.
export async function assertCompanyNotDeleted(tx: ScopedTx, workspaceId: string, companyId: string): Promise<void> {
  const [company] = await tx.$queryRaw<{ deletedAt: Date | null }[]>(
    Prisma.sql`SELECT "deletedAt" FROM "Company" WHERE "id" = ${companyId} AND "workspaceId" = ${workspaceId} FOR SHARE`,
  );
  if (!company || company.deletedAt) throw new ConflictError(COMPANY_DELETED_MESSAGE);
}
