import type { PrismaClient } from "../../../src/generated/prisma/client";

export async function hasMembership(db: PrismaClient, userId: string, workspaceId: string): Promise<boolean> {
  const row = await db.membership.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
    select: { id: true },
  });
  return row !== null;
}
