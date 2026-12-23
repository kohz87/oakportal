import { isTag, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";
import { readWordEdge } from "./read-word-edge";

// Says in the report what a Word table has that Oakportal's have not: rows of an exact height, turned text, lines across a cell, room between cells, a place of its own on the page.
export function noteTableParts(cx: Converter, table: Element, rows: readonly Element[]): void {
  const own = childNamed(table, "w:tblPr");
  if (childNamed(own, "w:tblpPr")) addNote(cx, "changed", "table-place", "This table has a place of its own on the page, with text around it. It stands between the paragraphs now.");
  if ([own, ...rows.map((row) => childNamed(row, "w:trPr"))].some((holder) => Number(childNamed(holder, "w:tblCellSpacing")?.attribs["w:w"] ?? 0) > 0)) addNote(cx, "changed", "table-room", "The room between the cells of this table is gone.");
  if (rows.some((row) => (childNamed(row, "w:tblPrEx")?.children ?? []).some(isTag))) addNote(cx, "changed", "table-lines", "A row of this table has lines or room of its own. They are gone.");
  if (rows.some((row) => childNamed(childNamed(row, "w:trPr"), "w:trHeight")?.attribs["w:hRule"] === "exact")) addNote(cx, "changed", "row-height", "A row of exactly one height grows with its text now.");
  for (const cell of rows.flatMap((row) => row.children.filter(isTag)).filter((one) => one.name === "w:tc")) {
    const properties = childNamed(cell, "w:tcPr");
    if (!["lrTb", undefined].includes(childNamed(properties, "w:textDirection")?.attribs["w:val"])) addNote(cx, "changed", "turned-text", "Text turned on its side in a table prints upright.");
    const lines = childNamed(properties, "w:tcBorders");
    if (["w:tl2br", "w:tr2bl"].some((name) => readWordEdge(childNamed(lines, name)) !== null)) addNote(cx, "changed", "line-look", "A line across a table cell is gone.");
  }
}
