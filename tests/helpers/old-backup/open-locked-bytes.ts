import { deriveKeyEncryptionKey } from "@/lib/backup/lock/derive-key-encryption-key";
import { openLockedStream } from "@/lib/backup/lock/open-locked-stream";
import { parseLockHeader } from "@/lib/backup/lock/parse-lock-header";
import { bytesFrom } from "./bytes-from";
import { withFileHandle } from "./with-file-handle";

// Opens a locked file held in memory with its password alone.
export async function openLockedBytes(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  const header = parseLockHeader(bytes);
  const kek = await deriveKeyEncryptionKey(password, header.lockSalt, header.kdf);
  return withFileHandle(bytes, (handle) => bytesFrom(openLockedStream(handle, kek)));
}
