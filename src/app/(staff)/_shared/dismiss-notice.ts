import { DISMISSED_NOTICES_EVENT, NOTICE_TOKEN_SEPARATOR, dismissedNoticesKey } from "./dismissed-notices-key";
import { noticeToken } from "./notice-token";
import { readDismissedNotices } from "./read-dismissed-notices";

/** Hides one system notice (as it reads now) in this workspace for the rest of this browser session, on every page, and tells the strips. A browser that refuses storage just keeps showing it. */
export function dismissNotice(workspaceId: string, notice: { id: string; text: string }): void {
  const kept = new Set(readDismissedNotices(workspaceId).split(NOTICE_TOKEN_SEPARATOR).filter(Boolean));
  kept.add(noticeToken(notice));
  try {
    window.sessionStorage.setItem(dismissedNoticesKey(workspaceId), [...kept].join(NOTICE_TOKEN_SEPARATOR));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(DISMISSED_NOTICES_EVENT));
}
