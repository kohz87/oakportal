import { db } from "@/lib/db/client";

// Lets the workspace be written again. Safe to call when no marker is set.
export async function clearRestoreMarker(workspaceId: string): Promise<void> {
  await db.workspace.updateMany({ where: { id: workspaceId, restoringSince: { not: null } }, data: { restoringSince: null } });
}
