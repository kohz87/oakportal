import { DISMISSED_NOTICES_EVENT } from "./dismissed-notices-key";

/** For useSyncExternalStore: calls onChange when notices are hidden in this tab. Returns the unsubscribe function. */
export function subscribeDismissedNotices(onChange: () => void): () => void {
  window.addEventListener(DISMISSED_NOTICES_EVENT, onChange);
  return () => window.removeEventListener(DISMISSED_NOTICES_EVENT, onChange);
}
