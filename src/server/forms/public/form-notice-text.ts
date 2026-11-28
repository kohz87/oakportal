import type { FormNoticeCode } from "./form-notice-code";

const TEXT: Record<FormNoticeCode, string> = {
  saved: "Your answers are saved. Keep the link below to come back to them.",
  uploaded: "Thank you. We have received your file.",
  resumed: "Welcome back. Your saved answers are filled in.",
  invalid: "Some answers are missing or not valid. Check the form and try again.",
  "saved-invalid": "Your answers are saved, but some need another look. Fix the marked questions, then keep the link below to come back.",
  "uploaded-invalid": "Thank you. We have received your file. Some other answers need another look; they are marked below.",
  rate: "Too many attempts in a short time. Wait a few minutes and try again.",
  closed: "This form is no longer taking answers.",
  failed: "That did not go through. Try again.",
  "draft-expired": "This saved link has expired. You can start the form again.",
};

// The sentence shown for a notice code.
export function formNoticeText(code: FormNoticeCode): string {
  return TEXT[code];
}
