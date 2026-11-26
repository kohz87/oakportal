import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";

// Removes a proof file that was stored for a close that then failed, so no orphan is left on disk or in the database.
// Only a file no deadline points at is removed. Never throws: cleanup must not hide the original error.
export async function discardProofFile(ctx: Ctx, fileId: string): Promise<void> {
  try {
    const scoped = getScopedDb(ctx);
    const used = await scoped.deadlineOccurrence.findFirst({ where: { closedProofFileId: fileId }, select: { id: true } });
    if (used) return;
    const file = await scoped.storedFile.findFirst({ where: { id: fileId }, select: { storageKey: true } });
    if (!file) return;
    await scoped.storedFile.deleteMany({ where: { id: fileId } });
    await getStorageProvider().remove(file.storageKey);
  } catch {
    // Best effort only.
  }
}
