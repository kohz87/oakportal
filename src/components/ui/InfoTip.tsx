"use client";

import { useCallback, useId, useRef, useState, type ReactNode } from "react";
import { useDismiss } from "@/components/shell/useDismiss";
import { Button } from "./Button";
import { Icon } from "./Icon";

export interface InfoTipProps {
  /** The accessible name of the (i) button, e.g. "About pinned signers". */
  label: string;
  /** What it says. */
  children: ReactNode;
  /** Names the tip text, so a field can list it in its aria-describedby. */
  id?: string;
}

// An (i) icon button with a short tooltip under it (right-aligned). It shows on hover and on keyboard focus of the
// button, a click or tap toggles it, and Escape or an outside click closes it. After Escape the tip stays hidden, though the button
// keeps its focus, until focus leaves the button and comes back (the "dismissed" class turns the focus and hover display off).
export function InfoTip({ label, children, id }: InfoTipProps) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const generatedId = useId();
  const tipId = id ?? generatedId;
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  return (
    <span className={dismissed ? "info-tip dismissed" : "info-tip"} ref={ref}>
      <Button
        variant="ghost"
        size="sm"
        className="info-tip-btn"
        aria-label={label}
        aria-describedby={tipId}
        aria-expanded={open}
        onClick={() => {
          setDismissed(false);
          setOpen((value) => !value);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          // Escape that hides a showing tip stops here: once hidden it is no longer the top layer, so a drawer around it would close too.
          if (open || (!dismissed && event.currentTarget.matches(":focus-visible"))) event.nativeEvent.stopPropagation();
          setOpen(false);
          setDismissed(true);
        }}
        onBlur={() => setDismissed(false)}
      >
        <Icon name="info" size={16} />
      </Button>
      <span role="tooltip" id={tipId} className={open ? "info-tip-pop open" : "info-tip-pop"}>
        {children}
      </span>
    </span>
  );
}
