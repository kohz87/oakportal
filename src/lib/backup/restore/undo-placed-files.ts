import type { PlacedFiles } from "./place-restore-files";
import { removeStoredFiles } from "./remove-stored-files";

// Takes away what a failed restore wrote: new files go, and the ones waiting to replace another are dropped, so the disk is as before.
export async function undoPlacedFiles(placed: PlacedFiles): Promise<void> {
  await removeStoredFiles(placed.put);
  for (const { file } of placed.waiting) await file.discard().catch(() => undefined);
}
