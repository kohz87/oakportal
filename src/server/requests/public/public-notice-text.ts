import type { PublicNoticeCode } from "./public-notice-code";

const TEXT: Record<PublicNoticeCode, string> = {
  uploaded: "Thank you. We have received your file.",
  rate: "Too many uploads in a short time. Wait a few minutes and try again.",
  invalid: "That file could not be uploaded. Use a PDF, PNG, JPEG, DOCX or XLSX file up to 25 MB, and enter your name.",
  closed: "This item is no longer open for uploads.",
  failed: "The upload did not go through. Try again.",
};

// The sentence shown for a notice code.
export function publicNoticeText(code: PublicNoticeCode): string {
  return TEXT[code];
}
