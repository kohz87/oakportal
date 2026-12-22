"use client";

import { useRef, type ReactNode, type RefObject } from "react";
import { moveMenuFocus } from "./move-menu-focus";
import { useMenuFocus } from "./useMenuFocus";

export interface MenuPopProps {
  /** Names the group for a screen reader, for example "More actions". */
  label: string;
  id?: string;
  /** Pass a ref when the parent needs to measure the popover. */
  popRef?: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}

// The popover of a menu button (disclosure pattern): a named group that takes focus on its first item when it opens and gives focus back to the button when it closes. Arrows, Home and End move between the items.
export function MenuPop({ label, id, popRef, children }: MenuPopProps) {
  const own = useRef<HTMLDivElement>(null);
  const ref = popRef ?? own;
  useMenuFocus(true, ref);
  return (
    <div className="pop" id={id} role="group" aria-label={label} ref={ref} onKeyDown={(event) => moveMenuFocus(event, event.currentTarget)}>
      {children}
    </div>
  );
}
