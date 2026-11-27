import type { FileHandle } from "node:fs/promises";
import { BackupImportError } from "./backup-import-error";

export async function readExactly(handle: FileHandle, buffer: Buffer, position: number): Promise<void> {
  const { bytesRead } = await handle.read(buffer, 0, buffer.length, position);
  if (bytesRead !== buffer.length) throw new BackupImportError("The backup file is damaged");
}
