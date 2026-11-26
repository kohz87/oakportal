import type { PrismaClient } from "@/generated/prisma/client";

const MAX_PASSES = 12;

// Removes a test workspace and every row the tests wrote into it, whatever module wrote it. Foreign keys are
// Restrict, so the tables that have a workspaceId column are cleared in passes: a table that still has rows
// pointing at it fails and is retried after the others. The workspace itself goes last.
export async function deleteTestWorkspace(db: PrismaClient, workspaceId: string): Promise<void> {
  const columns = await db.$queryRaw<{ table_name: string }[]>`
    SELECT table_name FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'workspaceId' AND table_name <> 'Workspace'`;
  // A rule's current version and the version's rule point at each other; clear the pointer so the rows can go.
  await db.$executeRawUnsafe(`UPDATE "DeadlineRule" SET "currentVersionId" = NULL WHERE "workspaceId" = $1`, workspaceId);
  let pending = columns.map((row) => row.table_name);
  for (let pass = 0; pass < MAX_PASSES && pending.length > 0; pass++) {
    const failed: string[] = [];
    for (const table of pending) {
      try {
        await db.$executeRawUnsafe(`DELETE FROM "${table.replace(/"/g, "")}" WHERE "workspaceId" = $1`, workspaceId);
      } catch {
        failed.push(table);
      }
    }
    if (failed.length === pending.length) break;
    pending = failed;
  }
  await db.workspace.delete({ where: { id: workspaceId } });
}
