import { BackupImportError } from "./backup-import-error";

// Default cap on the decompressed size of one import: 50 GB.
export const DEFAULT_IMPORT_MAX_BYTES = 50 * 1024 * 1024 * 1024;

// Reads OAKCLOUD_IMPORT_MAX_BYTES (whole bytes). Unset or blank uses the default; anything else must be a positive integer.
export function readImportMaxBytes(env: Record<string, string | undefined>): number {
  const raw = (env.OAKCLOUD_IMPORT_MAX_BYTES ?? "").trim();
  if (raw === "") return DEFAULT_IMPORT_MAX_BYTES;
  const value = Number(raw);
  if (!/^[0-9]+$/.test(raw) || !Number.isSafeInteger(value) || value <= 0) {
    throw new BackupImportError("OAKCLOUD_IMPORT_MAX_BYTES must be a positive whole number of bytes");
  }
  return value;
}
