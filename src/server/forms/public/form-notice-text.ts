import type { FormNoticeCode } from "./form-notice-code";

const TEXT: Record<FormNoticeCode, string> = {
  saved: "Your answers are saved. Keep the link below to come back to them.",
  uploaded: "Thank you. We have received your file.",
  removed: "The file was removed.",
  resumed: "Welcome back. Your saved answers are filled in.",
  invalid: "Some answers are missing or not valid. Check the form and try again.",
  "saved-invalid": "Your answers are saved, but some need another look. Fix the marked questions, then keep the link below to come back.",
  "uploaded-invalid": "Thank you. We have received your file. Some other answers need another look; they are marked below.",
  rate: "Too many attempts in a short time. Wait a few minutes and try again.",
  closed: "This form is no longer taking answers.",
  failed: "That did not go through. Try again.",
  stopped: "You cannot go on while the message on this page shows.",
  "ids-dropped": "This page was out of date, so the ID numbers saved for it were dropped. Enter them again, or leave them blank and press Continue to go on.",
  "draft-expired": "This saved link has expired. You can start the form again.",
  "draft-emailed": "If that address is right, the link is on its way. It can take a few minutes.",
  "draft-email-invalid": "Type a valid email address, such as name@example.com.",
  "draft-email-failed": "We could not send that email. Copy the link below instead, or try again later.",
  "draft-email-rate": "That link has been emailed several times already. Copy it from below, or try again in an hour.",
  entries: "Your answers are kept. Carry on with the form.",
  "name-checked": "We checked the company name. Read the result below, then go on, or change the name.",
  "copy-sent": "We have emailed you a link to your answers. It works for 7 days.",
  "copy-failed": "We could not email you a copy. Please try again later.",
  "copy-limit": "A copy was asked for too many times. Wait a while and try again.",
};

// The sentence shown for a notice code.
export function formNoticeText(code: FormNoticeCode): string {
  return TEXT[code];
}
