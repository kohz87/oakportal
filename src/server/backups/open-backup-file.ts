import type { FileHandle } from "node:fs/promises";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { openCheckedFile } from "@/lib/storage/open-checked-file";
import { unusableFileReason } from "./unusable-file-reason";

export interface OpenBackupFile {
  name: string;
  mimeType: string;
  sizeBytes: number;
  handle: FileHandle;
}

// Opens the stored file of a backup in the caller's workspace, checked against its checksum and never read into memory as a whole.
// The caller closes the handle.
export async function openBackupFile(ctx: Ctx, storedFileId: string): Promise<OpenBackupFile> {
  const file = await getScopedDb(ctx).storedFile.findFirst({
    where: { id: storedFileId },
    select: { name: true, mimeType: true, storageKey: true, sha256: true },
  });
  if (!file) throw new NotFoundError("File not found");
  const checked = await openCheckedFile(file.storageKey, file.sha256).catch((err: unknown) => unusableFileReason(err));
  if (checked === "missing") throw new ValidationError("The file of this backup is missing on the server's disk, so it cannot be used.");
  if (checked === "damaged") throw new ValidationError("This backup file is damaged on the server's disk, so it cannot be used.");
  return { name: file.name, mimeType: file.mimeType, sizeBytes: checked.sizeBytes, handle: checked.handle };
}
