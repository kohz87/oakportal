"use client";

import { Icon } from "@/components/ui";
import { OPEN_SEARCH_EVENT } from "./shell-keys";

/** Search pill in the top bar. Opens SearchPalette through a window event. */
export function SearchTrigger() {
  return (
    <button
      type="button"
      className="search"
      aria-label="Search Oakportal Ctrl K"
      title="Search clients, people, documents, forms, deadlines and pages (Ctrl K)"
      onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}
    >
      <Icon name="search" size={17} />
      <span>Search Oakportal</span>{" "}
      <span className="kbd">Ctrl K</span>
    </button>
  );
}
