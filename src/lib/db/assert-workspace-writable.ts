import { ConflictError } from "@/lib/errors";
import { db } from "./client";
import { isRestoreWriter } from "./is-restore-writer";
import { RESTORE_MARKER_MAX_MS, RESTORE_RUNNING_MESSAGE } from "./restore-marker-constants";

// Refuses a write to a workspace while a restore runs in it (Workspace.restoringSince is set and not stale). The restore's own
// work is let through. Reads never come here.
export async function assertWorkspaceWritable(workspaceId: string): Promise<void> {
  if (isRestoreWriter(workspaceId)) return;
  const row = await db.workspace.findUnique({ where: { id: workspaceId }, select: { restoringSince: true } });
  if (row?.restoringSince && Date.now() - row.restoringSince.getTime() < RESTORE_MARKER_MAX_MS) {
    throw new ConflictError(RESTORE_RUNNING_MESSAGE);
  }
}
