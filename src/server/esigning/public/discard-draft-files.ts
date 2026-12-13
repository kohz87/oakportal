import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { DRAFT_FILE_WHERE } from "./draft-file-where";

// Removes the picture files of drafts once their rows are gone. Call only after the transaction has committed. Only a draft
// picture that nothing refers to is touched, and its bytes go only after its row was really deleted. Never throws.
// Returns how many were removed.
export async function discardDraftFiles(ctx: Ctx, fileIds: readonly string[]): Promise<number> {
  if (fileIds.length === 0) return 0;
  const unused = { ...DRAFT_FILE_WHERE, esigningSignatureValues: { none: {} } };
  let removed = 0;
  try {
    const scoped = getScopedDb(ctx);
    const files = await scoped.storedFile.findMany({ where: { id: { in: [...fileIds] }, ...unused }, select: { id: true, storageKey: true } });
    for (const file of files) {
      const deleted = await scoped.storedFile.deleteMany({ where: { id: file.id, ...unused } });
      if (deleted.count !== 1) continue;
      removed++;
      try {
        await getStorageProvider().remove(file.storageKey);
      } catch (err) {
        // The row is gone, so no later run can find these bytes: the key is logged, and the rest of the batch goes on.
        logUnexpectedError("discard draft file " + file.storageKey, err);
      }
    }
  } catch (err) {
    logUnexpectedError("discard draft files", err);
  }
  return removed;
}
