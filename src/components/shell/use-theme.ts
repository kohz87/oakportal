"use client";

import { useSyncExternalStore } from "react";
import { readTheme } from "./read-theme";
import { saveTheme } from "./save-theme";
import { subscribeTheme } from "./subscribe-theme";
import type { Theme } from "./theme-type";

/** The current theme and a function that flips it. Every component using it stays in step. */
export function useTheme(): { theme: Theme; toggle: () => void } {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, (): Theme => "light");
  return { theme, toggle: () => saveTheme(theme === "dark" ? "light" : "dark") };
}
