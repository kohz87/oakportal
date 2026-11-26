import type { PrismaClient } from "../../../src/generated/prisma/client";

// The id of a live company in the workspace, found by its UEN, or null.
export async function findCompanyIdByUen(db: PrismaClient, workspaceId: string, uen: string): Promise<string | null> {
  const company = await db.company.findFirst({ where: { workspaceId, uen, deletedAt: null }, select: { id: true } });
  return company ? company.id : null;
}
