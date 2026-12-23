import { isTag, type ChildNode, type Element } from "domhandler";
import { AGREEMENT_PROTOTYPE_TAGS as TAGS } from "@/lib/templates/oak-doc/agreement-prototype-tags";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { elementText } from "@/lib/templates/oak-doc/element-text";
import { findControlsTagged } from "@/lib/templates/oak-doc/find-controls-tagged";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import type { FeeRow, FeeRowPart } from "@/lib/templates/sections/agreement-attrs-schema";
import { addNote } from "./add-note";
import type { Converter, Scope } from "./convert-types";
import { isWordOn } from "./is-word-on";
import { rowCells } from "./row-cells";
import { tableLooks } from "./table-looks";
import { tableRows, type WordCell } from "./table-rows";

// What each layout control stands for, and what it must stand in.
const ROW_CONTROLS: ReadonlyMap<string, { part: FeeRowPart; inside: FeeRowPart }> = new Map([
  [TAGS.feeCompany, { part: "company", inside: "once" }],
  [TAGS.feeSowRow, { part: "service", inside: "company" }],
  [TAGS.feeChargeRow, { part: "charge", inside: "service" }],
]);

// The fee layout inside a Word fee slot as the rows of one table, each with what it repeats for. "standard" when the slot has no layout, as
// the Word letter then prints the standard table; "unfit" when it is not one table with its rows in the order an Oakportal letter prints them.
export function feeLayout(cx: Converter, slot: Element, scope: Scope): FeeRow[] | "standard" | "unfit" {
  if (findControlsTagged(slot, TAGS.feeCompany).length === 0) return "standard";
  if ([...ROW_CONTROLS.keys()].some((tag) => findControlsTagged(slot, tag).length > 1)) return "unfit";
  const content = childNamed(slot, "w:sdtContent")?.children.filter(isTag) ?? [];
  const tables = content.filter((one) => one.name === "w:tbl");
  if (tables.length !== 1 || content.some((one) => one.name !== "w:tbl" && elementText(one).trim() !== "")) return "unfit";
  const rows: { part: FeeRowPart; header: boolean; cells: WordCell[]; element: Element; place: string }[] = [];
  let fits = true;
  const walk = (children: readonly ChildNode[], part: FeeRowPart): void => {
    for (const child of children.filter(isTag)) {
      if (child.name === "w:tr") {
        const header = rows.length === 0 && isWordOn(childNamed(childNamed(child, "w:trPr"), "w:tblHeader"));
        rows.push({ part, header, cells: rowCells(cx, child.children, { ...scope, inCell: true }), element: child, place: cx.place });
      } else if (child.name === "w:sdt") {
        const control = ROW_CONTROLS.get(sdtPropertyVal(child, "tag"));
        if (control?.inside === part) walk(childNamed(child, "w:sdtContent")?.children ?? [], control.part);
        else fits = false;
      } else if (elementText(child).trim() !== "") fits = false;
    }
  };
  walk(tables[0]!.children, "once");
  if (!fits) return "unfit";
  const { left, width } = tableLooks(cx, tables[0]!, rows);
  // The agreement's table has rows and cells of its own, but no place.
  if (left !== 0 || (width !== undefined && Math.abs(width * 20 - cx.textWidth) > 40)) addNote(cx, "changed", "table-width", "The table of fees is as wide as the text now.");
  return tableRows(cx, rows).map((row, index) => ({ part: rows[index]!.part, row }));
}
