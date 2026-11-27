import type { PrismaClient } from "@/generated/prisma/client";

const MAX_PASSES = 12;

// Removes many test workspaces at once, with every row they hold. Same method as deleteTestWorkspace (foreign keys are
// Restrict, so tables are cleared in passes and a table that still has dependants is retried), but each statement
// covers the whole batch, so thousands of leftover workspaces go in a few minutes.
export async function deleteTestWorkspaces(db: PrismaClient, workspaceIds: string[]): Promise<void> {
  if (workspaceIds.length === 0) return;
  const columns = await db.$queryRaw<{ table_name: string }[]>`
    SELECT table_name FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'workspaceId' AND table_name <> 'Workspace'`;
  await db.$executeRawUnsafe(`UPDATE "DeadlineRule" SET "currentVersionId" = NULL WHERE "workspaceId" = ANY($1::text[])`, workspaceIds);
  let pending = columns.map((row) => row.table_name);
  for (let pass = 0; pass < MAX_PASSES && pending.length > 0; pass++) {
    const failed: string[] = [];
    for (const table of pending) {
      try {
        await db.$executeRawUnsafe(`DELETE FROM "${table.replace(/"/g, "")}" WHERE "workspaceId" = ANY($1::text[])`, workspaceIds);
      } catch {
        failed.push(table);
      }
    }
    if (failed.length === pending.length) break;
    pending = failed;
  }
  await db.$executeRawUnsafe(`DELETE FROM "AuditLog" WHERE "workspaceId" = ANY($1::text[])`, workspaceIds);
  await db.$executeRawUnsafe(`DELETE FROM "Workspace" WHERE id = ANY($1::text[])`, workspaceIds);
}
