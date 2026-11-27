import { systemTheme } from "./system-theme";
import type { Theme } from "./theme-type";

/** The page's theme: the data-theme attribute (set by ThemeScript or a toggle); with none, the system's. */
export function readTheme(): Theme {
  const set = document.documentElement.dataset.theme;
  return set === "light" || set === "dark" ? set : systemTheme();
}
