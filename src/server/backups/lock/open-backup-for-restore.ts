import { gunzipStream } from "@/lib/backup/gunzip-stream";
import { isLockedMimeType } from "@/lib/backup/lock/is-locked-mime-type";
import { openLockedStream } from "@/lib/backup/lock/open-locked-stream";
import { readTarStream } from "@/lib/backup/tar/read-tar-stream";
import type { TarStreamEntry } from "@/lib/backup/tar/tar-types";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readHandle } from "@/lib/storage/read-handle";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findWorkspaceBackup } from "@/server/backups/find-workspace-backup";
import { openBackupFile } from "@/server/backups/open-backup-file";
import { restoreBackupSchema } from "./lock-schemas";
import { openFileKey } from "./open-file-key";
import { readStoredMimeType } from "./read-stored-mime-type";
import { takePasswordCheck } from "./take-password-check";

export interface OpenBackup {
  locked: boolean;
  // The archive's entries, read from the start of the file each time it is called. Act on nothing until a whole reading has ended
  // without an error: a locked file proves itself only at its last byte.
  entries(): AsyncIterable<TarStreamEntry>;
  close(): Promise<void>;
}

// Opens a completed backup for a preview or a restore. A locked file is read only after a password is given (rate limited). The file
// stays open until close(), so every reading sees the same bytes.
export async function openBackupForRestore(ctx: Ctx, input: unknown): Promise<OpenBackup> {
  const data = parseOrThrow(restoreBackupSchema, input);
  await requirePermission(ctx, "backup", "read");
  const row = await findWorkspaceBackup(ctx, data.backupId);
  if (row.status !== "COMPLETED" || !row.storedFileId) {
    throw new ValidationError("Only a completed backup can be previewed.");
  }
  const locked = isLockedMimeType(await readStoredMimeType(ctx, row.storedFileId));
  if (locked && !data.password) throw new ValidationError("Type the backup password to preview this backup.");
  if (locked) await takePasswordCheck(ctx, row.id);
  const { handle } = await openBackupFile(ctx, row.storedFileId);
  if (!locked || !data.password) return { locked, entries: () => readTarStream(gunzipStream(readHandle(handle))), close: () => handle.close() };
  try {
    const kek = await openFileKey(handle, data.password);
    return { locked, entries: () => readTarStream(gunzipStream(openLockedStream(handle, kek))), close: () => handle.close() };
  } catch (err) {
    await handle.close();
    throw err;
  }
}
