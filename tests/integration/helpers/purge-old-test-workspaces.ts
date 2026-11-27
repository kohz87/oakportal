import type { PrismaClient } from "@/generated/prisma/client";
import { deleteTestWorkspaces } from "./delete-test-workspaces";

const BATCH = 200;

// Deletes the workspaces tests left behind that were created before the cutoff. A test workspace has a slug that starts
// with "test-" (makeWorkspace, createTestWorkspace) or is one of the form tests' random "kopi-lane-xxxxxxxx" and
// "kopi-xxxxxxxx" slugs. Anything else, such as a seeded workspace, is never touched. A batch that fails is skipped and
// counted out, so one stubborn workspace cannot stop the rest. Returns how many workspaces were removed.
export async function purgeOldTestWorkspaces(db: PrismaClient, cutoff: Date): Promise<number> {
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Workspace"
    WHERE "createdAt" < ${cutoff} AND (slug LIKE 'test-%' OR slug ~ '^(kopi-lane|kopi)-[0-9a-f]{8}$')`;
  let removed = 0;
  for (let start = 0; start < rows.length; start += BATCH) {
    const ids = rows.slice(start, start + BATCH).map((row) => row.id);
    try {
      await deleteTestWorkspaces(db, ids);
      removed += ids.length;
    } catch {
      // Left for the next run.
    }
  }
  return removed;
}
