type Fieldish = { closest: (selector: string) => unknown };

// Whether a change in this field counts as the person having typed something worth keeping: it is inside a form, not marked
// data-no-discard (search boxes and the like), and, when panel is given, belongs to that panel and not to a dialog opened
// inside it. Takes anything with closest() so it can be checked without a page.
export function countsAsTyped(target: Fieldish | null, panel?: unknown): boolean {
  if (target === null || typeof target.closest !== "function") return false;
  if (target.closest("form") === null || target.closest("[data-no-discard]") !== null) return false;
  return panel === undefined || target.closest("[role=dialog]") === panel;
}
