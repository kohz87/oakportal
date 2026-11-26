import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { discardStoredFile } from "@/server/vault/discard-stored-file";

// Undoes one storeFormUpload: removes its FormUpload row, then the stored file and its bytes. Used when a response that
// attached the file fails, so the file does not stay behind as an orphan. Never throws.
export async function discardFormUpload(ctx: Ctx, upload: { uploadId: string; fileId: string }): Promise<void> {
  const scoped = getScopedDb(ctx);
  await scoped.formUpload.deleteMany({ where: { id: upload.uploadId, submissionId: null } }).catch(() => undefined);
  const file = await scoped.storedFile.findFirst({ where: { id: upload.fileId }, select: { id: true, storageKey: true } }).catch(() => null);
  if (file) await discardStoredFile(ctx, file);
}
