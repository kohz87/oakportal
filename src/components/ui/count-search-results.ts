const RESULT_ITEMS = "table.t tbody tr:not(:has(.empty)), .list > *, .qh-list > li, .esg-cards > *, .board-card";

// How many results the page shows now: table rows, list rows, question rows, envelope cards or board cards. An empty-state row is not a result.
export function countSearchResults(): number {
  return document.querySelector("main")?.querySelectorAll(RESULT_ITEMS).length ?? 0;
}
