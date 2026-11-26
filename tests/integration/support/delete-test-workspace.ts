import type { PrismaClient } from "@/generated/prisma/client";

// Removes a test workspace and the rows the tests wrote into it.
export async function deleteTestWorkspace(db: PrismaClient, workspaceId: string): Promise<void> {
  await db.outboxEmail.deleteMany({ where: { workspaceId } });
  await db.connector.deleteMany({ where: { workspaceId } });
  await db.storedFile.deleteMany({ where: { workspaceId } });
  await db.jobRun.deleteMany({ where: { workspaceId } });
  await db.workspace.delete({ where: { id: workspaceId } });
}
