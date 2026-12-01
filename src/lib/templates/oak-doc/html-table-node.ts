import { isTag, type Element } from "domhandler";
import { htmlBlockNodes } from "./html-block-nodes";
import { htmlParagraph } from "./html-paragraph";
import { htmlTableRows } from "./html-table-rows";
import type { ResolutionPrototype } from "./resolution-prototype";
import { wordElement } from "./word-element";

const TABLE_WIDTH = 9000;

// An HTML table in agreement wording as a Word table: single borders, columns of equal width, each cell holding its own paragraphs.
export function htmlTableNode(table: Element, prototype: ResolutionPrototype): Element {
  const rows = htmlTableRows(table.children).map((row) => row.children.filter((cell): cell is Element => isTag(cell) && (cell.name === "td" || cell.name === "th")));
  const columns = Math.max(1, ...rows.map((cells) => cells.length));
  const width = Math.floor(TABLE_WIDTH / columns);
  const border = (name: string) => wordElement(name, { "w:val": "single", "w:sz": "4", "w:space": "0", "w:color": "000000" });
  const properties = wordElement("w:tblPr", {}, [
    wordElement("w:tblW", { "w:w": String(width * columns), "w:type": "dxa" }),
    wordElement("w:tblBorders", {}, ["w:top", "w:left", "w:bottom", "w:right", "w:insideH", "w:insideV"].map(border)),
    wordElement("w:tblLayout", { "w:type": "fixed" }),
  ]);
  const grid = wordElement("w:tblGrid", {}, Array.from({ length: columns }, () => wordElement("w:gridCol", { "w:w": String(width) })));
  const body = rows.map((cells) =>
    wordElement(
      "w:tr",
      {},
      cells.map((cell) => {
        const blocks = htmlBlockNodes(cell.children, prototype);
        return wordElement("w:tc", {}, [wordElement("w:tcPr", {}, [wordElement("w:tcW", { "w:w": String(width), "w:type": "dxa" })]), ...(blocks.length > 0 ? blocks : [htmlParagraph(prototype, [])])]);
      }),
    ),
  );
  return wordElement("w:tbl", {}, [properties, grid, ...body]);
}
