"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { focusAfterMore } from "./focus-after-more";
import { useDismiss } from "./useDismiss";

export interface PriorityMoreProps {
  buttonClass: string;
  /** False when everything fits: the button stays in place (to be measured) but out of sight. */
  needed: boolean;
  children: ReactNode;
}

const ITEMS = "a, button";

// The trailing "More" menu of a priority+ strip: a .pop kept on screen by PopClamp. Arrow keys move through it, Home and End
// jump, Escape closes and returns to the button, and leaving it with Tab closes it.
export function PriorityMore({ buttonClass, needed, children }: PriorityMoreProps) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useDismiss(wrap, open, () => setOpen(false));
  // When the strip widens and More goes away, forget that it was open so it never reopens by itself.
  useEffect(() => {
    if (!needed) setOpen(false);
  }, [needed]);
  const items = () => Array.from(menu.current?.querySelectorAll<HTMLElement>(ITEMS) ?? []);
  const focusAt = (pick: (list: HTMLElement[], at: number) => number) => {
    const list = items();
    if (!list.length) return;
    const at = list.indexOf(document.activeElement as HTMLElement);
    list[(pick(list, at) + list.length) % list.length]?.focus();
  };
  const onButtonKey = (event: KeyboardEvent) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    setOpen(true);
    // The menu mounts on the next render; focus its first (or last) entry then.
    requestAnimationFrame(() => focusAt((list) => (event.key === "ArrowUp" ? list.length - 1 : 0)));
  };
  const onMenuKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown") focusAt((_, at) => at + 1);
    else if (event.key === "ArrowUp") focusAt((_, at) => at - 1);
    else if (event.key === "Home") focusAt(() => 0);
    else if (event.key === "End") focusAt((list) => list.length - 1);
    else if (event.key === "Escape") {
      // React redraws before the key reaches the document, where the menu would no longer be the top layer: a drawer would close too.
      event.nativeEvent.stopPropagation();
      setOpen(false);
      button.current?.focus();
    } else return;
    event.preventDefault();
  };
  return (
    <span
      className="pn-more"
      ref={wrap}
      data-off={needed ? undefined : ""}
      onBlur={(event) => {
        if (!wrap.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        type="button"
        ref={button}
        className={cx(buttonClass, "pn-btn")}
        aria-haspopup="menu"
        aria-expanded={needed && open}
        tabIndex={needed ? undefined : -1}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onButtonKey}
      >
        More <span aria-hidden="true">▾</span>
      </button>
      {needed && open ? (
        <div className="pop pn-pop" role="menu" ref={menu} onKeyDown={onMenuKey} onClick={(event) => {
            setOpen(false);
            const picked = (event.target as HTMLElement).closest<HTMLElement>(ITEMS);
            if (picked) focusAfterMore(wrap.current?.closest<HTMLElement>(".pn") ?? null, picked, button.current);
          }}>
          {children}
        </div>
      ) : null}
    </span>
  );
}
