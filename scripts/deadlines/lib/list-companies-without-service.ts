import type { PrismaClient } from "../../../src/generated/prisma/client";

// Ids of live companies that have a year end but no active service. Deadlines come from a service's rules, so none can be made for these.
export async function listCompaniesWithoutService(db: PrismaClient, workspaceId: string): Promise<string[]> {
  const rows = await db.company.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      financialYearEndDay: { not: null },
      financialYearEndMonth: { not: null },
      clientServices: { none: { status: "ACTIVE", deletedAt: null } },
    },
    select: { id: true },
    orderBy: { id: "asc" },
  });
  return rows.map((row) => row.id);
}
