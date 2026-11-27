// The messages in a dialog or drawer that have text (empty alert slots are skipped). A dialog opened inside another panel
// (a drawer's edit dialog) keeps its own messages: only those whose nearest panel is this one count.
export function visibleAlerts(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>('[role="alert"]')).filter(
    (el) => (el.textContent ?? "").trim() !== "" && el.closest('[role="dialog"]') === panel,
  );
}
