import type { FileHandle } from "node:fs/promises";
import type { Readable } from "node:stream";
import type { Ctx } from "@/lib/ctx/types";
import { openBackupFile } from "./open-backup-file";

const CHUNK_BYTES = 256 * 1024;

export interface BackupDownload {
  fileName: string;
  mimeType: string;
  // The file in pieces. It closes the file when it ends or is stopped.
  stream: Readable;
}

// A backup's file ready to be sent. `before` runs once the file is open and its checksum is right, and before any byte can leave: the
// password check and the audit entry go there. If it throws, the file is closed and nothing is sent.
export async function backupDownload(ctx: Ctx, storedFileId: string, before: (handle: FileHandle) => Promise<void>): Promise<BackupDownload> {
  const { handle, name, mimeType } = await openBackupFile(ctx, storedFileId);
  try {
    await before(handle);
  } catch (err) {
    await handle.close();
    throw err;
  }
  return { fileName: name, mimeType, stream: handle.createReadStream({ start: 0, highWaterMark: CHUNK_BYTES }) };
}
