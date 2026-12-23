// Puts the keyboard in the first box of a panel without moving the page.
export function focusFirst(panel: HTMLElement | null): void {
  panel?.querySelector<HTMLElement>("input,select,textarea,button")?.focus({ preventScroll: true });
}
