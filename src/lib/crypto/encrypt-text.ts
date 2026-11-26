import { createCipheriv, randomBytes } from "node:crypto";
import { CIPHER_ALGORITHM, CIPHER_VERSION, IV_BYTES } from "./cipher-format";
import { getEncryptionKey } from "./encryption-key";

// Encrypts UTF-8 text with AES-256-GCM. Output: "v1:<iv>:<tag>:<data>" with base64 parts.
export function encryptText(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(CIPHER_ALGORITHM, key, iv);
  const data = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [CIPHER_VERSION, iv.toString("base64"), tag.toString("base64"), data.toString("base64")].join(":");
}
