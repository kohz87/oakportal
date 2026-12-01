import { notificationStorageKey } from "./notification-storage-key";

/** The stored read marks of this person and workspace as one text (empty when none, or when storage is not available). */
export function readNotificationMarks(scope: string): string {
  try {
    return window.localStorage.getItem(notificationStorageKey(scope)) ?? "";
  } catch {
    return "";
  }
}
