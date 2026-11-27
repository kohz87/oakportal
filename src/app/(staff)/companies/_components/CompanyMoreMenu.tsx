"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui";

export interface CompanyMoreMenuProps {
  /** Whether the tick boxes for bulk actions are shown. */
  selecting: boolean;
  onSelecting: (next: boolean) => void;
  /** Shows the "Select rows" switch (people who can change companies). */
  canSelect: boolean;
  /** Number of filters set inside the menu, shown on the button so a hidden filter is visible. */
  activeCount?: number;
  children: ReactNode;
}

// "More" button next to Columns: holds the extras the mockup does not show by default, namely "My companies",
// saved views and bulk selection. Same popover look as the Columns chooser.
export function CompanyMoreMenu({ selecting, onSelecting, canSelect, activeCount = 0, children }: CompanyMoreMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div className="colsel co-more" ref={rootRef}>
      <button type="button" className="btn sm" aria-expanded={open} aria-controls="co-more-pop" onClick={() => setOpen((v) => !v)}>
        <Icon name="filter" size={15} />
        {activeCount > 0 ? "Views " + activeCount : "Views"}
      </button>
      {open ? (
        <div className="pop co-more-pop" id="co-more-pop">
          {children}
          {canSelect ? (
            <label>
              <input type="checkbox" checked={selecting} onChange={(event) => onSelecting(event.target.checked)} />
              Select rows for bulk actions
            </label>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
