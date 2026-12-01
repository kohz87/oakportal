import { dismissedNoticesKey } from "./dismissed-notices-key";

/** What this browser session hid in this workspace, as one text (empty when nothing, or when storage is not available). */
export function readDismissedNotices(workspaceId: string): string {
  try {
    return window.sessionStorage.getItem(dismissedNoticesKey(workspaceId)) ?? "";
  } catch {
    return "";
  }
}
