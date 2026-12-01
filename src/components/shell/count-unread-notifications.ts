import { notificationKey } from "./notification-key";
import type { NotificationItem } from "./types";

/** How many of the items have not been marked read. */
export function countUnreadNotifications(items: readonly NotificationItem[], read: ReadonlySet<string>): number {
  return items.filter((item) => !read.has(notificationKey(item))).length;
}
