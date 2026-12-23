import { isTag, type ChildNode, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { Block, Converter, Scope } from "./convert-types";
import { enterControl } from "./enter-control";
import { isWordOn } from "./is-word-on";
import { noteWordPart } from "./note-word-part";
import { noteTableParts } from "./note-table-parts";
import { rowCells } from "./row-cells";
import { sameCondition } from "./same-condition";
import { tableLooks } from "./table-looks";
import { tableRows, type WordCell } from "./table-rows";

// One Word table, with its lines, widths and room. Rows that are repeated or have a condition cannot be so inside a table, so the table is cut there into tables one under the
// other: the heading row, the row for each person, the total. They have the same widths, no space between them and one line where they meet, so they print as the one table they were. Every word stays, in order.
export function wordTable(cx: Converter, table: Element, scope: Scope): Block[] {
  cx.tables += 1;
  const title = (scope.inCell ? cx.place + ", inner table" : "Table " + cx.tables) + ", row ";
  const rows: { scope: Scope; header: boolean; cells: WordCell[]; element: Element; place: string }[] = [];
  const walk = (children: readonly ChildNode[], inner: Scope): void => {
    for (const child of children.filter(isTag)) {
      if (child.name === "w:tr") {
        cx.place = title + (rows.length + 1);
        const properties = childNamed(child, "w:trPr");
        if (childNamed(properties, "w:gridBefore") || childNamed(properties, "w:gridAfter")) addNote(cx, "changed", "merged-cells", "This row does not line up with the others. Check the table.");
        rows.push({ scope: inner, header: rows.length === 0 && isWordOn(childNamed(properties, "w:tblHeader")), cells: rowCells(cx, child.children, { ...inner, inCell: true }), element: child, place: cx.place });
      } else if (child.name === "w:sdt") {
        cx.place = title + (rows.length + 1);
        const entered = enterControl(cx, child, inner);
        walk(entered.children, entered.scope);
      } else if (noteWordPart(cx, child)) walk(child.children, inner);
    }
  };
  const around = cx.tableStyle;
  cx.tableStyle = childNamed(childNamed(table, "w:tblPr"), "w:tblStyle")?.attribs["w:val"] ?? "";
  walk(table.children, scope);
  cx.tableStyle = around;
  cx.place = title.replace(/, row $/, "");
  noteTableParts(cx, table, rows.map((row) => row.element));
  if (childNamed(table, "w:tblPr") && scope.inCell) addNote(cx, "changed", "inner-table", "A table stands inside a table cell. Check how it prints.");
  const parts: (typeof rows)[] = [];
  for (const row of rows) {
    const before = parts.at(-1)?.[0]?.scope;
    if (before && before.repeat === row.scope.repeat && sameCondition(before.rule, row.scope.rule)) parts.at(-1)!.push(row);
    else parts.push([row]);
  }
  const look = tableLooks(cx, table, rows, parts.length > 1);
  if (parts.length > 1) cx.cuts += 1;
  if (parts.length > 1 && look.width === undefined) addNote(cx, "changed", "table-split", "Some rows repeat or have a condition, so this table is " + parts.length + " tables now, one under the other. Check the column widths.");
  return parts.map((part): Block => {
    const content: TiptapNode[] = tableRows(cx, part);
    return { node: { type: "table", attrs: { look: { ...look, ...(parts.length > 1 ? { cut: cx.cuts } : {}) } }, content }, rule: part[0]!.scope.rule, repeat: part[0]!.scope.repeat, list: null, breakBefore: false, breakAfter: false, place: part[0]!.place };
  });
}
