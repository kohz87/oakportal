import { NOTICE_TOKEN_SEPARATOR } from "./dismissed-notices-key";
import { noticeToken } from "./notice-token";

// The notices the person has not hidden. `hidden` is the stored text of hidden notices (see noticeToken). A notice whose text has changed since it was hidden is shown again.
export function noticesNotHidden<T extends { id: string; text: string }>(notices: readonly T[], hidden: string): T[] {
  const tokens = new Set(hidden.split(NOTICE_TOKEN_SEPARATOR).filter(Boolean));
  return notices.filter((notice) => !tokens.has(noticeToken(notice)));
}
