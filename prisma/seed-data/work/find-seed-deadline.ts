import type { PrismaClient } from "../../../src/generated/prisma/client";

// One deadline of a company, found by its identity: milestone key and operative due date.
export async function findSeedDeadline(
  db: PrismaClient,
  workspaceId: string,
  companyId: string,
  milestoneKey: string,
  dueDate: string,
): Promise<{ id: string; status: string } | null> {
  return db.deadlineOccurrence.findFirst({
    where: { workspaceId, companyId, milestoneKey, operativeDueDate: new Date(dueDate + "T00:00:00.000Z") },
    select: { id: true, status: true },
  });
}
