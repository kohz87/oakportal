import type { Element } from "domhandler";
import { isTag } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import type { WordCell } from "./table-rows";

// How wide the columns of a Word table are, in twentieths of a point: as its grid says, or else its cells. Null when the file does not tell all of them.
export function tableColumns(table: Element, rows: readonly { cells: readonly WordCell[] }[]): number[] | null {
  const count = Math.max(0, ...rows.map(({ cells }) => cells.reduce((sum, cell) => sum + cell.span, 0)));
  const grid = (childNamed(table, "w:tblGrid")?.children.filter(isTag) ?? []).filter((one) => one.name === "w:gridCol").map((one) => Number(one.attribs["w:w"]) || 0);
  const isWhole = (widths: readonly number[]) => widths.length === count && count > 0 && widths.every((one) => one >= 20);
  if (isWhole(grid)) return grid;
  const widths = Array.from({ length: count }, () => 0);
  for (const { cells } of rows) {
    let at = 0;
    for (const { element, span } of cells) {
      const own = childNamed(childNamed(element, "w:tcPr"), "w:tcW")?.attribs ?? {};
      if (span === 1 && (own["w:type"] ?? "dxa") === "dxa") widths[at] = Math.max(widths[at]!, Number(own["w:w"]) || 0);
      at += span;
    }
  }
  return isWhole(widths) ? widths : null;
}
