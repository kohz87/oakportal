"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui";
import { useDismiss } from "./useDismiss";

export interface TopBarPickersProps {
  /** The company the page is showing (or "All companies"), for the button's hover text. */
  summary: string;
  /** True when one company is picked, so the narrow-screen button shows a dot. */
  filtered: boolean;
  /** True when there is more than one workspace to pick from. */
  hasWorkspaces: boolean;
  children: ReactNode;
}

/** The workspace and company pickers. From 1100px they sit in the top bar; from 768 to 1099px they fold into one icon button that opens them as a popover, and on a phone or at high zoom as a row under the bar. It closes on Escape, on a click outside, on a page change and after a pick. */
export function TopBarPickers({ summary, filtered, hasWorkspaces, children }: TopBarPickersProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useDismiss(ref, open, () => setOpen(false));
  // A pick by keyboard (Enter) changes the shown company without a click on a row: the row closes whenever the choice changes.
  useEffect(() => setOpen(false), [summary]);
  return (
    <span
      className="top-pick"
      ref={ref}
      onBlur={(event) => {
        // Focus moving to something outside the row closes it (a click on nothing is the outside-click rule in useDismiss).
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        className="iconbtn top-pick-btn"
        aria-expanded={open}
        aria-controls="top-pickers"
        aria-label={hasWorkspaces ? "Workspace and company" : "Company"}
        title={"Showing: " + summary}
        data-on={filtered ? "" : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="filter" size={18} />
      </button>
      <div
        className="top-pickers"
        id="top-pickers"
        data-open={open ? "" : undefined}
        // Escape closes the whole row in one press, even when the company list inside it handles the key first.
        onKeyDownCapture={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        onChange={(event) => {
          // Typing in the company search fires this too: the row must stay open while the person types (a pick closes it, below).
          if (!(event.target as HTMLElement).closest(".cpick")) setOpen(false);
        }}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest(".cpick-opt")) setOpen(false);
        }}
      >
        {children}
      </div>
    </span>
  );
}
