import { hkdfSync } from "node:crypto";
import { FILE_KEY_INFO, KEY_BYTES } from "./lock-constants";

// Per-file AES key: HKDF-SHA256 of the key-encryption key with the file's own salt.
export function deriveFileKey(kek: Buffer, fileSalt: Buffer): Buffer {
  return Buffer.from(hkdfSync("sha256", kek, fileSalt, Buffer.from(FILE_KEY_INFO, "utf8"), KEY_BYTES));
}
