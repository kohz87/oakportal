import { createDecipheriv } from "node:crypto";
import { CIPHER_ALGORITHM, CIPHER_VERSION, IV_BYTES, TAG_BYTES } from "./cipher-format";
import { getEncryptionKey } from "./encryption-key";

// Reverses encryptText. Throws if the format is unknown or the data was altered.
export function decryptText(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 4 || parts[0] !== CIPHER_VERSION) {
    throw new Error("Encrypted value has an unknown format.");
  }
  const iv = Buffer.from(parts[1], "base64");
  const tag = Buffer.from(parts[2], "base64");
  const data = Buffer.from(parts[3], "base64");
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES) {
    throw new Error("Encrypted value has an invalid IV or tag length.");
  }
  const decipher = createDecipheriv(CIPHER_ALGORITHM, getEncryptionKey(), iv);
  decipher.setAuthTag(tag);
  try {
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("Could not decrypt value. The data was altered or ENCRYPTION_KEY has changed.");
  }
}
