// Short codes for the notice on a public form page. The page turns a code into a sentence; no text from the URL is shown.
export type FormNoticeCode =
  | "saved"
  | "uploaded"
  | "removed"
  | "resumed"
  | "invalid"
  | "saved-invalid"
  | "uploaded-invalid"
  | "rate"
  | "closed"
  | "failed"
  | "stopped"
  | "ids-dropped"
  | "draft-expired"
  | "draft-emailed"
  | "draft-email-invalid"
  | "draft-email-failed"
  | "draft-email-rate"
  | "entries"
  | "name-checked"
  | "copy-sent"
  | "copy-failed"
  | "copy-limit";

export const FORM_NOTICE_CODES: readonly FormNoticeCode[] = [
  "saved",
  "uploaded",
  "removed",
  "resumed",
  "invalid",
  "saved-invalid",
  "uploaded-invalid",
  "rate",
  "closed",
  "failed",
  "stopped",
  "ids-dropped",
  "draft-expired",
  "draft-emailed",
  "draft-email-invalid",
  "draft-email-failed",
  "draft-email-rate",
  "entries",
  "name-checked",
  "copy-sent",
  "copy-failed",
  "copy-limit",
];
