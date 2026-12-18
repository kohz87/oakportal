// Keys are code identifiers; anything else never reaches a style element.
const KEY = /^[A-Za-z0-9_-]+$/;

/**
 * The CSS that hides the given columns of one table box, from the WIDE width up (phone cards keep every column). Only child
 * combinators are used, so a table nested in a cell is never touched. !important: a hidden column stays hidden whatever a page's own
 * sheet says about its cells, or the columns after it would shift. The text columns still shown (those with a weight) share the
 * whole width again, or the hidden ones' share would go to the pills, dates and amounts.
 */
export function hiddenColumnCss(boxId: string, keys: readonly string[], columns: readonly { key: string; weight?: number }[] = []): string {
  const safe = keys.filter((key) => KEY.test(key));
  if (safe.length === 0) return "";
  const box = `.t-scroll[data-box="${boxId.replace(/["\\]/g, "")}"]>table`;
  const selectors = safe.flatMap((key) => [
    `${box}>colgroup>col[data-col="${key}"]`,
    `${box}>thead>tr>[data-col="${key}"]`,
    `${box}>tbody>tr>[data-col="${key}"]`,
    `${box}>tfoot>tr>[data-col="${key}"]`,
  ]);
  const text = columns.filter((column) => column.weight && KEY.test(column.key) && !safe.includes(column.key));
  const total = text.reduce((sum, column) => sum + (column.weight ?? 0), 0);
  // !important: it replaces the share ColumnWidths set inline on the col.
  const shares = text.map((column) => `${box}>colgroup>col[data-col="${column.key}"]{--col-w:${(((column.weight ?? 0) / total) * 100).toFixed(3)}%!important}`);
  return `@media (min-width:768px) and (min-height:561px),(min-width:901px){${selectors.join(",")}{display:none!important}${shares.join("")}}`;
}
