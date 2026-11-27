import { BackupImportError } from "./backup-import-error";
import { MAX_ENTRY_NAME_BYTES } from "./constants";

// Splits an archive entry name or a storage key into segments. Refuses traversal, absolute paths, backslashes, NUL bytes and empty segments.
export function splitSafePath(path: string): string[] {
  const unsafe = () => new BackupImportError("The backup contains an unsafe file name");
  if (path.length === 0) throw unsafe();
  if (Buffer.byteLength(path, "utf8") > MAX_ENTRY_NAME_BYTES) {
    throw new BackupImportError("The backup contains a file name that is too long");
  }
  if (path.includes("\0") || path.includes("\\") || path.startsWith("/") || /^[A-Za-z]:/.test(path)) throw unsafe();
  const segments = path.split("/");
  if (segments.some((segment) => segment === "" || segment === "." || segment === "..")) throw unsafe();
  return segments;
}
