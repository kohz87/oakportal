import { createDecipheriv, createHash } from "node:crypto";

// Oakcloud's layout (src/lib/encryption.ts): AES-256-GCM, key = SHA-256 of the ENCRYPTION_KEY text, value = "iv:tag:data" in hex.
// Its IV is 16 bytes and its tag 16 bytes. Error messages never include the value or the key.
const SOURCE_IV_BYTES = 16;
const SOURCE_TAG_BYTES = 16;
const HEX = /^(?:[0-9a-fA-F]{2})+$/;

export function decryptSourceSecret(ciphertext: string, sourceKey: string): string {
  const parts = ciphertext.split(":");
  if (parts.length !== 3 || !parts.every((part) => HEX.test(part))) {
    throw new Error("A source secret has an unknown format.");
  }
  const iv = Buffer.from(parts[0], "hex");
  const tag = Buffer.from(parts[1], "hex");
  if (iv.length !== SOURCE_IV_BYTES || tag.length !== SOURCE_TAG_BYTES) {
    throw new Error("A source secret has an invalid IV or tag length.");
  }
  const key = createHash("sha256").update(sourceKey, "utf8").digest();
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(Buffer.from(parts[2], "hex")), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("A source secret could not be decrypted with SOURCE_ENCRYPTION_KEY.");
  }
}
