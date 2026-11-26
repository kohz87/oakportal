"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";
import { THEME_STORAGE_KEY } from "./shell-keys";
import { applyTheme } from "./apply-theme";
import { storedTheme } from "./stored-theme";
import { systemTheme } from "./system-theme";
import type { Theme } from "./theme-type";


/** Sun/moon button. Remembers the choice; with no choice saved, the page follows the system. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const stored = storedTheme();
    if (stored) applyTheme(stored);
    setTheme(stored ?? systemTheme());
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be blocked; the choice still applies for this page view.
    }
    setTheme(next);
  }

  const dark = theme === "dark";
  return (
    <button
      type="button"
      className="iconbtn"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      <Icon name={dark ? "sun" : "moon"} size={18} />
    </button>
  );
}
