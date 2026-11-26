import type { PrismaClient } from "../../../src/generated/prisma/client";

// The user id of a workspace member with this name, or null.
export async function findMemberIdByName(db: PrismaClient, workspaceId: string, name: string): Promise<string | null> {
  const member = await db.membership.findFirst({ where: { workspaceId, user: { name } }, select: { userId: true } });
  return member ? member.userId : null;
}
