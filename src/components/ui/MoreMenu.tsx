"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { MenuPop } from "./MenuPop";

export interface MoreMenuProps {
  label: string;
  /** Words on the button instead of the three dots, for a menu of one kind of action (for example "Remove…"). */
  text?: string;
  children: (close: () => void) => ReactNode;
}

// A "more" (three dots) button that opens a small .pop menu under it; closes on an outside click or Escape.
export function MoreMenu({ label, text, children }: MoreMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const popId = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  // The menu hangs from its button's right edge; when the button sits near the left of a narrow screen it would run off
  // the left side, so slide it back in (8px margin).
  useLayoutEffect(() => {
    const pop = popRef.current;
    if (!open || !pop) return;
    pop.style.right = "";
    const left = pop.getBoundingClientRect().left;
    if (left < 8) pop.style.right = String(left - 8) + "px";
  }, [open]);
  return (
    <span className="colsel" ref={ref}>
      <Button size="sm" aria-label={label} aria-expanded={open} aria-controls={open ? popId : undefined} onClick={() => setOpen((value) => !value)}>
        {text ?? <Icon name="more" size={16} />}
      </Button>
      {open ? (
        <MenuPop label={label} id={popId} popRef={popRef}>
          {children(close)}
        </MenuPop>
      ) : null}
    </span>
  );
}
