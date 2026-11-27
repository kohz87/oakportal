"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Button } from "./Button";
import { Icon } from "./Icon";

export interface MoreMenuProps {
  label: string;
  children: (close: () => void) => ReactNode;
}

// A "more" (three dots) button that opens a small .pop menu under it; closes on an outside click or Escape.
export function MoreMenu({ label, children }: MoreMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  return (
    <span className="colsel" ref={ref}>
      <Button size="sm" aria-label={label} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Icon name="more" size={16} />
      </Button>
      {open ? <div className="pop">{children(close)}</div> : null}
    </span>
  );
}
