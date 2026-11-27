const DISK_CODES = new Set(["ENOSPC", "EIO", "EACCES", "EPERM", "EROFS", "EMFILE", "ENFILE"]);

// A short code that is stored and shown. Never the error text, which can name a file or a row.
export function importFailureCode(err: unknown): string {
  if (err instanceof Error && err.name === "BackupImportError") return "backup_refused";
  const code = (err as { code?: unknown } | null)?.code;
  if (typeof code === "string" && DISK_CODES.has(code)) return "disk_error";
  return "run_failed";
}
