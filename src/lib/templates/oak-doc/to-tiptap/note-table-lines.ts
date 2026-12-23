import { isTag, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";
import { isWordOn } from "./is-word-on";

// Says in the report that a Word table without lines prints with lines now.
export function noteTableLines(cx: Converter, table: Element): void {
  const lines = childNamed(childNamed(table, "w:tblPr"), "w:tblBorders")?.children.filter(isTag);
  if (lines && lines.length > 0 && !lines.some((line) => line.attribs["w:val"] !== "nil" && isWordOn(line))) addNote(cx, "changed", "table-lines", "This table had no lines. Oakportal prints lines around every cell.");
}
