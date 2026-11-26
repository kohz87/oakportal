import { PUBLIC_NOTICE_CODES, type PublicNoticeCode } from "./public-notice-code";

// The notice code from the query string, or null when it is missing or unknown.
export function parseNoticeCode(raw: string | undefined): PublicNoticeCode | null {
  return PUBLIC_NOTICE_CODES.find((code) => code === raw) ?? null;
}
