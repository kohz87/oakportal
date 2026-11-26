import type { Theme } from "./theme-type";

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}
