import { db } from "@/lib/db/client";

// Marks the workspace as restoring: the scoped client refuses writes to it until clearRestoreMarker.
export async function setRestoreMarker(workspaceId: string): Promise<void> {
  await db.workspace.update({ where: { id: workspaceId }, data: { restoringSince: new Date() } });
}
