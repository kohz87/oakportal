import { NOTIFICATIONS_READ_STORAGE_PREFIX } from "./notification-read-keys";

/** The storage key for one person in one workspace, so two people on one browser, or one person in two workspaces, never share read marks. */
export function notificationStorageKey(scope: string): string {
  return NOTIFICATIONS_READ_STORAGE_PREFIX + scope;
}
