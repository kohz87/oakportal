import { NOTIFICATIONS_READ_EVENT, NOTIFICATIONS_READ_LIMIT } from "./notification-read-keys";
import { notificationStorageKey } from "./notification-storage-key";
import { parseNotificationMarks } from "./parse-notification-marks";
import { readNotificationMarks } from "./read-notification-marks";

/** Remembers these notification keys as read for this person and workspace and tells every bell. A browser that refuses storage just keeps them unread. */
export function markNotificationsRead(scope: string, keys: readonly string[]): void {
  const merged = [...parseNotificationMarks(readNotificationMarks(scope)), ...keys];
  const kept = [...new Set(merged)].slice(-NOTIFICATIONS_READ_LIMIT);
  try {
    window.localStorage.setItem(notificationStorageKey(scope), kept.join("\n"));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(NOTIFICATIONS_READ_EVENT));
}
