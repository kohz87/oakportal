"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Badge } from "./Badge";
import { Button } from "./Button";

export interface FilterPopoverProps {
  label?: string;
  activeCount: number;
  children: ReactNode;
}

// "Filters" pill button with a count of active filters. Opens a small .pop card holding the
// selects and date inputs passed as children. Closes on outside click, Escape or route change.
export function FilterPopover({ label = "Filters", activeCount, children }: FilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  return (
    <div className="filter-wrap" ref={ref}>
      <Button size="sm" icon="filter" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((v) => !v)}>
        {label}
        {activeCount > 0 ? <Badge>{activeCount}</Badge> : null}
      </Button>
      {open ? (
        <div className="pop filter-pop" role="dialog" aria-label={label}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
