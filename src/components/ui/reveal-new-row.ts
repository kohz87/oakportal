// Sent on the document when a row is being looked for, so a list with closed groups can open the one that holds it.
export const REVEAL_ROW_EVENT = "oak-reveal-row";

// How long to keep looking for a new row: the page has to refresh with it first.
const GIVE_UP_MS = 5000;
const LOOK_EVERY_MS = 120;
const MARK_MS = 2600;

// After something is added, scrolls the new row into view and marks it for a moment (the row carries data-row-id).
// The page is still refreshing when this is called, so it keeps looking for a few seconds. The id is parked on the page
// root while it looks, so a collapsed group (the chart of accounts) can open itself to show the row. Returns a stop function.
export function revealNewRow(id: string): () => void {
  const root = document.documentElement;
  root.dataset.revealRow = id;
  document.dispatchEvent(new Event(REVEAL_ROW_EVENT));
  const started = Date.now();
  let marked: number | undefined;
  const look = window.setInterval(() => {
    const row = Array.from(document.querySelectorAll<HTMLElement>("[data-row-id]")).find((el) => el.dataset.rowId === id);
    if (row) {
      window.clearInterval(look);
      delete root.dataset.revealRow;
      row.scrollIntoView({ block: "center", behavior: "smooth" });
      row.classList.add("row-new");
      marked = window.setTimeout(() => row.classList.remove("row-new"), MARK_MS);
    } else if (Date.now() - started > GIVE_UP_MS) {
      window.clearInterval(look);
      delete root.dataset.revealRow;
    }
  }, LOOK_EVERY_MS);
  return () => {
    window.clearInterval(look);
    if (marked !== undefined) window.clearTimeout(marked);
    if (root.dataset.revealRow === id) delete root.dataset.revealRow;
  };
}
