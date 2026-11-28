import { AppError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

export type SigningNoticeCode =
  | "consented"
  | "code-sent"
  | "code-ok"
  | "code-wrong"
  | "code-locked"
  | "code-expired"
  | "signed"
  | "declined"
  | "check"
  | "conflict"
  | "rate"
  | "failed";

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
  consented: "Thanks. You can now continue.",
  "code-sent": "We sent a six-digit code to your email. It expires in 10 minutes.",
  "code-ok": "Code accepted.",
  "code-wrong": "That code is not right. Check the email and try again.",
  "code-locked": "Too many wrong codes, so this link is locked. Ask the sender to unlock your link.",
  "code-expired": "That code has expired. Ask for a new one.",
  signed: "Signed. Thank you.",
  declined: "You declined to sign. The sender has been told.",
  check: "Something is missing. Draw or type your signature and fill in every required answer, then press Sign again.",
  conflict: "This is not possible right now. Refresh the page and check its status.",
  rate: "Too many attempts. Try again later.",
  failed: "Something went wrong. Please try again.",
};
