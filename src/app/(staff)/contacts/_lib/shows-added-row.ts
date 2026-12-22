// Whether the "added to Oakportal" line of a contact's history belongs on this page. That line is not a stored row: it stands for the
// start of a record that came in by import, so in every order but oldest first it is the last row of the whole list (page size `size`,
// `stored` real rows before it) and shows on the last page only. When the real rows fill their last page exactly, the line is alone on
// one more page. (Oldest first it is the first row, and the page places it itself.)
export function showsAddedRow(page: number, size: number, stored: number): boolean {
  return stored < page * size && stored >= (page - 1) * size;
}
