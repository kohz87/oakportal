import type { PrismaClient } from "../../../src/generated/prisma/client";

// The deadline a seeded task links to: the company's earliest open deadline with this milestone, else its earliest of any status.
export async function findSeedTaskDeadline(db: PrismaClient, workspaceId: string, companyId: string, milestoneKey: string): Promise<string | null> {
  const base = { workspaceId, companyId, milestoneKey };
  const open = await db.deadlineOccurrence.findFirst({ where: { ...base, status: "OPEN" }, orderBy: { operativeDueDate: "asc" }, select: { id: true } });
  if (open) return open.id;
  const any = await db.deadlineOccurrence.findFirst({ where: base, orderBy: { operativeDueDate: "asc" }, select: { id: true } });
  return any?.id ?? null;
}
