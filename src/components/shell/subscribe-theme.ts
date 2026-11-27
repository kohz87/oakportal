import { THEME_EVENT } from "./shell-keys";

/** Subscribes to theme changes (for useSyncExternalStore); returns the unsubscribe function. */
export function subscribeTheme(onChange: () => void): () => void {
  window.addEventListener(THEME_EVENT, onChange);
  return () => window.removeEventListener(THEME_EVENT, onChange);
}
