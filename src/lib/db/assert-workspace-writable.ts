import { ConflictError } from "@/lib/errors";
import { db } from "./client";
import { isRestoreWriter } from "./is-restore-writer";
import { RESTORE_MARKER_MAX_MS, RESTORE_RUNNING_MESSAGE } from "./restore-marker-constants";

// A client that can run a raw query: the transaction client of a scoped $transaction.
export type RestoreMarkerReader = {
  $queryRaw<T = unknown>(query: TemplateStringsArray, ...values: unknown[]): PromiseLike<T>;
};

// Refuses a write to a workspace while a restore runs in it (Workspace.restoringSince is set and not stale). The restore's own
// work is let through. Reads never come here. Inside a transaction pass its client as reader, so the check reuses the
// transaction's connection instead of taking a second one from the pool.
export async function assertWorkspaceWritable(workspaceId: string, reader?: RestoreMarkerReader): Promise<void> {
  if (isRestoreWriter(workspaceId)) return;
  let since: Date | null | undefined;
  if (reader) {
    const rows = await reader.$queryRaw<Array<{ restoringSince: Date | null }>>`SELECT "restoringSince" FROM "Workspace" WHERE "id" = ${workspaceId}`;
    since = rows[0]?.restoringSince;
  } else {
    since = (await db.workspace.findUnique({ where: { id: workspaceId }, select: { restoringSince: true } }))?.restoringSince;
  }
  if (since && Date.now() - since.getTime() < RESTORE_MARKER_MAX_MS) {
    throw new ConflictError(RESTORE_RUNNING_MESSAGE);
  }
}
