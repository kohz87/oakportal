import { isTag, type ChildNode } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import type { Converter, Scope } from "./convert-types";
import { enterControl } from "./enter-control";
import { isStructureTag } from "./is-structure-tag";
import { noteWordPart } from "./note-word-part";
import type { WordCell } from "./table-rows";
import { wordCell } from "./word-cell";

// The cells of one Word table row, also those inside a control. A field around a whole cell is the cell's text.
export function rowCells(cx: Converter, children: readonly ChildNode[], scope: Scope): WordCell[] {
  return children.filter(isTag).flatMap((child): WordCell[] => {
    if (child.name === "w:tc") return [wordCell(cx, child, scope)];
    if (child.name === "w:sdt") {
      const holder = childNamed(child, "w:sdtContent");
      const only = holder?.children.filter(isTag).filter((one) => one.name === "w:tc") ?? [];
      if (!isStructureTag(sdtPropertyVal(child, "tag")) && only.length === 1) return [wordCell(cx, only[0]!, scope, child)];
      return rowCells(cx, enterControl(cx, child, { ...scope, inCell: true }).children, scope);
    }
    return noteWordPart(cx, child) ? rowCells(cx, child.children, scope) : [];
  });
}
