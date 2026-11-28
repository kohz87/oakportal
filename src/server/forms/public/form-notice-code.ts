// Short codes for the notice on a public form page. The page turns a code into a sentence; no text from the URL is shown.
export type FormNoticeCode =
  | "saved"
  | "uploaded"
  | "resumed"
  | "invalid"
  | "saved-invalid"
  | "uploaded-invalid"
  | "rate"
  | "closed"
  | "failed"
  | "draft-expired";

export const FORM_NOTICE_CODES: readonly FormNoticeCode[] = [
  "saved",
  "uploaded",
  "resumed",
  "invalid",
  "saved-invalid",
  "uploaded-invalid",
  "rate",
  "closed",
  "failed",
  "draft-expired",
];
