import type { FormNoticeCode } from "@/server/forms/public/form-notice-code";

const CODES: readonly FormNoticeCode[] = ["saved", "saved-invalid", "draft-emailed", "draft-email-invalid", "draft-email-failed", "draft-email-rate"];

// Whether the page shows the saved-link card: straight after saving, and again after any try at emailing the link (even one that was
// refused for the limit, which is exactly when the person needs the link on screen).
export function showsResumeCard(msg: FormNoticeCode | null): boolean {
  return msg !== null && CODES.includes(msg);
}
