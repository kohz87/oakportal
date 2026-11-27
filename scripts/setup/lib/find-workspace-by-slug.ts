import type { PrismaClient } from "../../../src/generated/prisma/client";

export async function findWorkspaceBySlug(db: PrismaClient, slug: string): Promise<{ id: string } | null> {
  return db.workspace.findUnique({ where: { slug }, select: { id: true } });
}
