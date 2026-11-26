import type { PrismaClient } from "@/generated/prisma/client";

// The Oakportal workspace for the slug. It must exist (the migrator creates it) and carry the Oakcloud tenant id.
export async function loadTargetWorkspace(db: PrismaClient, slug: string, tenantId: string): Promise<{ id: string; name: string }> {
  const workspace = await db.workspace.findUnique({ where: { slug }, select: { id: true, name: true } });
  if (!workspace) throw new Error("The workspace " + slug + " does not exist in Oakportal yet: run the migrator for it first");
  if (workspace.id !== tenantId) throw new Error("The workspace id does not match the Oakcloud tenant id");
  return workspace;
}
