import type { Theme } from "./theme-type";
import { THEME_STORAGE_KEY } from "./shell-keys";

export function storedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}
