import { db } from "@/lib/db/client";
import { parseCreatedWorkspaces } from "./created-workspace-entry";

// The person who ran an earlier import of the same backup file (same sha256) that created this workspace, or null. The current row
// (excludeImportId) is never an "earlier" one: a re-run reuses its own row. Used when a re-run finds the workspace already there.
export async function findEarlierImporter(backupSha256: string, workspaceId: string, excludeImportId?: string): Promise<string | null> {
  const runs = await db.oakcloudImport.findMany({
    where: { sha256: backupSha256, ...(excludeImportId === undefined ? {} : { id: { not: excludeImportId } }) },
    orderBy: { createdAt: "desc" },
    select: { createdWorkspaces: true },
  });
  for (const run of runs) {
    const found = parseCreatedWorkspaces(run.createdWorkspaces).find((entry) => entry.workspaceId === workspaceId);
    if (found) return found.createdById;
  }
  return null;
}
