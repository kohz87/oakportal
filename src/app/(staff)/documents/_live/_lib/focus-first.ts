// Puts the keyboard in the first box of a panel without moving the page.
export function focusFirst(panel: HTMLElement | null): void {
  const first = (what: string) => panel?.querySelector<HTMLElement>(what);
  (first("input,select,textarea,[role=switch]") ?? first("button"))?.focus({ preventScroll: true });
}
