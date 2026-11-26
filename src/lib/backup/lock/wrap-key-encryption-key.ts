import { encryptText } from "../../crypto/encrypt-text";

// Seals the key-encryption key with ENCRYPTION_KEY so scheduled backups can seal without a person present.
export function wrapKeyEncryptionKey(kek: Buffer): string {
  return encryptText(kek.toString("base64"));
}
