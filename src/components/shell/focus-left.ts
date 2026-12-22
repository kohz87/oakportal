import { pressedOutside } from "./pressed-outside";

type Area = { contains: (node: Node) => boolean };

// Whether focus moving to target has left a popover, for closing it. Not counted as leaving: its own date calendar, a box around it
// (a click on its padding focuses that) and a dialog it opened, which is drawn elsewhere on the page.
export function focusLeft(area: Area | null, target: Element | null): boolean {
  if (area === null || target === null || !pressedOutside(area, target)) return false;
  if (target.contains(area as unknown as Node)) return false;
  const modal = target.closest('[aria-modal="true"]');
  return modal === null || modal.contains(area as unknown as Node);
}
