import { isAbsolute } from "node:path";

// Rejects keys that could escape the storage root: "..", absolute paths, backslashes and NUL bytes.
export function assertSafeKey(key: string): void {
  const unsafe =
    key.length === 0 ||
    key.includes("..") ||
    key.includes("\\") ||
    key.includes("\0") ||
    key.startsWith("/") ||
    isAbsolute(key);
  if (unsafe) throw new Error("Storage key is not allowed.");
}
