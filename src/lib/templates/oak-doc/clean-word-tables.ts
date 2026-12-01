import type { ParentNode } from "domhandler";
import { childNamed } from "./child-named";
import { detachNode } from "./detach-node";
import { findDescendants } from "./find-descendants";
import { wordElement } from "./word-element";

// Makes the filled part valid Word: a table with no rows is removed, then every table cell gets the paragraph Word requires. (Filling
// can empty a cell by removing a condition block, or empty a table by removing every row.) Returns how many things it fixed.
export function cleanWordTables(root: ParentNode): number {
  let fixed = 0;
  for (const table of findDescendants(root, "w:tbl").reverse()) {
    if (childNamed(table, "w:tr") === undefined) {
      detachNode(table);
      fixed += 1;
    }
  }
  for (const cell of findDescendants(root, "w:tc")) {
    if (childNamed(cell, "w:p") === undefined) {
      const paragraph = wordElement("w:p");
      paragraph.parent = cell;
      cell.children.push(paragraph);
      fixed += 1;
    }
  }
  return fixed;
}
