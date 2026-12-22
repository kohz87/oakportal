import type { KeyboardEvent } from "react";
import { valueMenuStep } from "./value-menu-step";
import { visibleFocusables } from "./visible-focusables";

// Arrows, Home and End move between the items of an open menu. A box inside a menu keeps these keys for its own text or choice,
// and a key an item already handled is left alone. Headings take no focus, so they are stepped over.
export function moveMenuFocus(event: KeyboardEvent<HTMLElement>, menu: HTMLElement): void {
  const target = event.target as HTMLElement;
  if (event.defaultPrevented || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName)) return;
  const items = visibleFocusables(menu);
  const to = valueMenuStep(event.key, items.indexOf(target), items.length);
  if (to === null) return;
  event.preventDefault();
  items[to]?.focus();
}
