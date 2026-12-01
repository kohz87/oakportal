import { NOTIFICATIONS_READ_EVENT } from "./notification-read-keys";
import { notificationStorageKey } from "./notification-storage-key";

/** Subscribes to read-mark changes of one person and workspace, in this tab and in other tabs (for useSyncExternalStore); returns the unsubscribe function. */
export function subscribeNotificationMarks(scope: string, onChange: () => void): () => void {
  const key = notificationStorageKey(scope);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === key) onChange();
  };
  window.addEventListener(NOTIFICATIONS_READ_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(NOTIFICATIONS_READ_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
