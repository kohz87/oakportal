import type { Ctx } from "@/lib/ctx/types";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { discardStoredFile } from "@/server/vault/discard-stored-file";

// Removes the temporary PDF of a staff notice. A failure is logged, not thrown: the notice has already been handed over or has already failed.
export async function discardTemporaryNoticePdf(ctx: Ctx, temporary: { storedFileId: string; storageKey: string } | null): Promise<void> {
  if (temporary === null) return;
  try {
    await discardStoredFile(ctx, { id: temporary.storedFileId, storageKey: temporary.storageKey });
  } catch (err) {
    logUnexpectedError("Temporary notice PDF could not be removed", err);
  }
}
