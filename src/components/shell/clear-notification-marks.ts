import { NOTIFICATIONS_READ_STORAGE_PREFIX } from "./notification-read-keys";

/** Forgets every read mark kept in this browser (sign-out). */
export function clearNotificationMarks(): void {
  try {
    const storage = window.localStorage;
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter((key): key is string => key?.startsWith(NOTIFICATIONS_READ_STORAGE_PREFIX) === true);
    for (const key of keys) storage.removeItem(key);
  } catch {
    return;
  }
}
