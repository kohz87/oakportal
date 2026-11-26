import { FORM_NOTICE_CODES, type FormNoticeCode } from "./form-notice-code";

// The notice code from the query string, or null when it is missing or unknown.
export function parseFormNotice(raw: string | undefined): FormNoticeCode | null {
  return FORM_NOTICE_CODES.find((code) => code === raw) ?? null;
}
