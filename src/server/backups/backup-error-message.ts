import { AppError } from "@/lib/errors";

// The text a person sees when a backup fails. Internal detail is logged, never shown.
export function backupErrorMessage(err: unknown): string {
  if (err instanceof AppError) return err.message;
  return "The backup could not be finished. Try again, or check the server log.";
}
