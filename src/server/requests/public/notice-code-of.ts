import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import type { PublicNoticeCode } from "./public-notice-code";

// Maps a thrown error from an upload to the notice the person sees. Only the code leaves the server.
export function noticeCodeOf(err: unknown): PublicNoticeCode {
  if (err instanceof ValidationError) return "invalid";
  if (err instanceof ConflictError || err instanceof NotFoundError || err instanceof PermissionError) return "closed";
  return "failed";
}
