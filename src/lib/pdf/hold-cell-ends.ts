// Keeps the space under the last line of a table row on the page of that line, as Word does: a line for which only its words have room goes to the next page. A browser lets such a space run off the page. Word goes by the cell that reaches furthest down.
// Only for cells that print to the point as in Word (look-css.ts); the space is drawn by a rule of the page (cell-page-css.ts).
// It is sent to the printing browser as text, so it holds all it needs and uses nothing from outside.
export function holdCellEnds(root: HTMLElement): void {
  // The lines of a full page stand up to half a millimetre higher here than in Word, which rounds each one up: about a point, which the rule of the page takes off again.
  const LAG = 4 / 3;
  // All rows are measured before any changes, so that the page is laid out once and not for each row.
  const rows = Array.from(root.querySelectorAll("tr"), (row) =>
    Array.from(row.children).flatMap((cell) => {
      const last = cell.lastElementChild;
      if (!(cell instanceof HTMLElement) || !(last instanceof HTMLElement) || !cell.style.getPropertyValue("--oak-over")) return [];
      const after = /^(?:P|H[1-4])$/.test(last.nodeName) ? parseFloat(getComputedStyle(last).marginBottom) : 0;
      return [{ cell, after, high: last.getBoundingClientRect().bottom - cell.getBoundingClientRect().top + after }];
    }),
  );
  for (const ends of rows) {
    const most = Math.max(...ends.map(({ high }) => high));
    for (const { cell, after, high } of ends) if (after > 0 && high > most - 1) cell.style.setProperty("--oak-end", after + LAG + "px");
  }
}
