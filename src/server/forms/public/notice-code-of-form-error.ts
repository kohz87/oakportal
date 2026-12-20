import { FormStoppedError } from "./form-stopped-error";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import type { FormNoticeCode } from "./form-notice-code";

// Maps a thrown error from a form post to the notice the person sees. Only the code leaves the server.
export function noticeCodeOfFormError(err: unknown): FormNoticeCode {
  if (err instanceof FormStoppedError) return "stopped";
  if (err instanceof ValidationError) return "invalid";
  if (err instanceof NotFoundError || err instanceof ConflictError || err instanceof PermissionError) return "closed";
  return "failed";
}
