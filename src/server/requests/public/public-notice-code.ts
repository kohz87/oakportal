// Short codes for the notice under a public request page. The page turns a code into a sentence and never shows
// text taken from the URL.
export type PublicNoticeCode = "uploaded" | "rate" | "invalid" | "closed" | "failed";

export const PUBLIC_NOTICE_CODES: readonly PublicNoticeCode[] = ["uploaded", "rate", "invalid", "closed", "failed"];
