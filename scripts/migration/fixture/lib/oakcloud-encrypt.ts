import { createCipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Encrypts text the way Oakcloud's src/lib/encryption.ts does: AES-256-GCM, key = SHA-256 of the key text,
 * 16-byte IV, result "iv:tag:data" in hex. Used only to make the fixture's made-up connector secrets.
 */
export function oakcloudEncrypt(plaintext: string, keyText: string): string {
  const key = createHash("sha256").update(keyText).digest();
  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return [iv.toString("hex"), cipher.getAuthTag().toString("hex"), data.toString("hex")].join(":");
}
