import { applyTheme } from "./apply-theme";
import { THEME_EVENT, THEME_STORAGE_KEY } from "./shell-keys";
import type { Theme } from "./theme-type";

/** Applies and remembers a theme choice, and tells every toggle on the page. */
export function saveTheme(next: Theme): void {
  applyTheme(next);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Storage can be blocked; the choice still applies for this page view.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}
