"use client";

import { Icon } from "@/components/ui";
import { OPEN_SEARCH_EVENT } from "./shell-keys";

/** Search pill in the top bar. Opens SearchPalette through a window event. */
export function SearchTrigger() {
  return (
    <button
      type="button"
      className="search"
      aria-label="Search"
      title="Search clients, people, documents and pages (Ctrl K)"
      onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}
    >
      <Icon name="search" size={17} />
      <span>Search clients, people, documents and pages</span>
      <span className="kbd">Ctrl K</span>
    </button>
  );
}
