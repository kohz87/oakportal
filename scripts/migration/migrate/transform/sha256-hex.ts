import { createHash } from "node:crypto";

// SHA-256 of the file bytes, as StoredFile.sha256 stores it.
export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
