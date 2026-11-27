import type { PrismaClient } from "../../../src/generated/prisma/client";

// The workspace is ACTIVE by default. Its firm details stay empty until the portal fills them in.
export async function createWorkspace(db: PrismaClient, name: string, slug: string): Promise<string> {
  const workspace = await db.workspace.create({ data: { name, slug }, select: { id: true } });
  return workspace.id;
}
