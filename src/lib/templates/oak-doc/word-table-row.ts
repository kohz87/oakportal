import type { Element } from "domhandler";
import { wordElement } from "./word-element";

// A table row that does not split across pages (and repeats at the top of each page when it is the header).
export function wordTableRow(cells: Element[], header = false): Element {
  return wordElement("w:tr", {}, [wordElement("w:trPr", {}, [wordElement("w:cantSplit"), ...(header ? [wordElement("w:tblHeader")] : [])]), ...cells]);
}
