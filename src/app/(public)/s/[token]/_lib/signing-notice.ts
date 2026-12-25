import { AppError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

export type SigningNoticeCode =
  | "code-sent"
  | "code-ok"
  | "code-wrong"
  | "code-locked"
  | "code-expired"
  | "signed"
  | "declined"
  | "check"
  | "conflict"
  | "session"
  | "rate"
  | "failed"
  | "handoff"
  | "saved-applied"
  | "saved-unreadable"
  | "read-first";

// Maps a thrown error to a notice code. The page shows only the code, never the message or a stack.
export function noticeForError(err: unknown): SigningNoticeCode {
  if (err instanceof AppError) {
    if (err.code === "VALIDATION_FAILED") return "check";
    if (err.code === "CONFLICT") return "conflict";
    if (err.code === "NOT_FOUND") return "conflict";
  }
  logUnexpectedError("Signing action failed", err);
  return "failed";
}

export const SIGNING_NOTICE_TEXT: Record<SigningNoticeCode, string> = {
  "code-sent": "We sent a six-digit code to your email. It expires in 10 minutes.",
  "code-ok": "Code accepted.",
  "code-wrong": "That code is not right. Check the email and try again.",
  "code-locked": "Too many wrong codes, so this link is locked. Ask the sender to unlock your link.",
  "code-expired": "That code has expired. Ask for a new one.",
  signed: "Signed. Thank you.",
  declined: "Your decline is recorded.",
  check: "Nothing was signed. Check your signature and answers, then press Finish signing again.",
  conflict: "This is not possible right now. Refresh the page and check its status.",
  session: "Your session ended. Get a new code to carry on.",
  rate: "Too many attempts. Try again later.",
  failed: "Something went wrong. Please try again.",
  handoff: "We could not open your signing page from that link. Go back to Oakportal to see where the envelope stands, and press Sign now again if it is offered.",
  "saved-applied": "Your saved signature is in place. Fill in what is left, then press Finish signing.",
  "saved-unreadable": "We couldn't read your saved signature. Please sign by hand.",
  "read-first": "Others have filled in parts of these documents. Read them before you sign.",
};
