// What cannot be used while a search is catching up: the rows, boards and cards, the tabs and tiles, the chips and the pager.
const BLOCKED = "table.t tbody, .list, .qh-list, .board-col, .esg-cards, .seg, .stat-row, .chips, nav[aria-label*='ages']";

// Marks the page's main area while a search box's results are out of date: the list under it dims, and everything in
// BLOCKED that does not hold the search box itself becomes inert, so neither a click nor the keyboard reaches a stale row,
// tab, tile or pager link.
export function markSearchScope(from: Element | null, searching: boolean): void {
  const scope = document.querySelector("main");
  if (!scope) return;
  if (!searching) {
    scope.removeAttribute("data-searching");
    scope.querySelectorAll("[data-stale-inert]").forEach((element) => {
      element.removeAttribute("inert");
      element.removeAttribute("data-stale-inert");
    });
    return;
  }
  scope.setAttribute("data-searching", "true");
  scope.querySelectorAll(BLOCKED).forEach((element) => {
    if (from && element.contains(from)) return;
    element.setAttribute("inert", "");
    element.setAttribute("data-stale-inert", "");
  });
}
