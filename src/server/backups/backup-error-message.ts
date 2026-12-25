import { AppError } from "@/lib/errors";

const DISK_FULL = ["ENOSPC", "EDQUOT"];

// The text a person sees when a backup fails. Internal detail is logged, never shown.
export function backupErrorMessage(err: unknown): string {
  if (err instanceof AppError) return err.message;
  if (DISK_FULL.includes(String((err as { code?: unknown } | null)?.code))) return "The server's disk is full, so the backup could not be finished. Make room, then try again.";
  return "The backup could not be finished. Try again, or check the server log.";
}
