// The messages in a dialog or drawer that have text (empty alert slots are skipped).
export function visibleAlerts(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>('[role="alert"]')).filter((el) => (el.textContent ?? "").trim() !== "");
}
