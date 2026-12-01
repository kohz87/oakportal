"use client";

import { Icon } from "@/components/ui";
import { useTheme } from "./use-theme";

/** Sun/moon button. Remembers the choice; with no choice saved, the page follows the system. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      className="iconbtn theme-btn"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      <Icon name={dark ? "sun" : "moon"} size={18} />
    </button>
  );
}
