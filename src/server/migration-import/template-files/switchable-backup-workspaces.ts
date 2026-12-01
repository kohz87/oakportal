import { listWorkspacesForUser } from "@/lib/workspace/list-workspaces-for-user";

// The current names (from the database, not the backup file) of the backup's workspaces that this person can switch to.
// A workspace they cannot open is not named, so a backup never reveals other workspaces to them.
export async function switchableBackupWorkspaces(userId: string | null, backupWorkspaceIds: readonly string[]): Promise<string[]> {
  if (!userId || backupWorkspaceIds.length === 0) return [];
  const mine = await listWorkspacesForUser(userId);
  return mine.filter((workspace) => backupWorkspaceIds.includes(workspace.workspaceId)).map((workspace) => workspace.name);
}
