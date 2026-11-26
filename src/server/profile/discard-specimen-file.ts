import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";

// Removes a replaced or deleted specimen image: the row first, then the bytes. Failures are ignored; an orphan file is harmless.
export async function discardSpecimenFile(ctx: Ctx, fileId: string | null): Promise<void> {
  if (!fileId) return;
  const scoped = getScopedDb(ctx);
  const file = await scoped.storedFile.findFirst({ where: { id: fileId }, select: { storageKey: true } });
  if (!file) return;
  const removed = await scoped.storedFile.deleteMany({ where: { id: fileId } }).catch(() => null);
  if (removed) await getStorageProvider().remove(file.storageKey).catch(() => undefined);
}
