import { Prisma } from "@/generated/prisma/client";

export interface CompanyDates {
  lastArFiledDate: Date | null;
  accountsDueDate: Date | null;
}

// Locks a live company's row until the transaction ends (SELECT ... FOR UPDATE) and returns its two compliance dates, or null when the
// company is gone or in the recycle bin. A person's save of a date waits for the lock, so the dates read here are the ones the
// update that follows replaces, and the audit entry's "before" is true. Call it first in the transaction.
export async function lockCompanyDates(tx: Pick<Prisma.TransactionClient, "$queryRaw">, workspaceId: string, companyId: string): Promise<CompanyDates | null> {
  const rows = await tx.$queryRaw<CompanyDates[]>(
    Prisma.sql`SELECT "lastArFiledDate", "accountsDueDate" FROM "Company" WHERE "id" = ${companyId} AND "workspaceId" = ${workspaceId} AND "deletedAt" IS NULL FOR UPDATE`,
  );
  return rows[0] ?? null;
}
