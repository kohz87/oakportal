import { shortHash } from "./short-hash";
import type { NotificationItem } from "./types";

/** What "read" is remembered by: the item's id and a short hash of its wording, so "3 filings overdue" becoming "4 filings overdue" is unread again and no wording (it can hold a person's name) is stored. */
export function notificationKey(item: NotificationItem): string {
  return item.id + "|" + shortHash(item.title);
}
