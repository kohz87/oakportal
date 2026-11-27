import { createDecipheriv, type DecipherGCM } from "node:crypto";
import { TAG_BYTES } from "./constants";
import { deriveBackupKey } from "./derive-backup-key";
import type { ArchiveFrame } from "./read-archive-frame";

// AES-256-GCM decipher with the file's tag set. The tag is checked when the stream ends, so callers must read to the end.
export function createArchiveDecipher(password: string, frame: ArchiveFrame): DecipherGCM {
  const key = deriveBackupKey(password, frame.header.salt);
  const decipher = createDecipheriv("aes-256-gcm", key, frame.header.iv, { authTagLength: TAG_BYTES });
  decipher.setAuthTag(frame.tag);
  return decipher;
}
