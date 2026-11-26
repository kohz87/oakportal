import { decryptText } from "../../crypto/decrypt-text";
import { KEY_BYTES } from "./lock-constants";
import { BackupLockError } from "./lock-errors";

// Opens the sealed key-encryption key. Used only by the scheduled sealing path.
export function unwrapKeyEncryptionKey(wrapped: string): Buffer {
  const key = Buffer.from(decryptText(wrapped), "base64");
  if (key.length !== KEY_BYTES) throw new BackupLockError("The backup key is damaged. Set the backup password again.");
  return key;
}
