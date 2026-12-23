import { Element, type ChildNode } from "domhandler";
import { childNamed } from "./child-named";
import { detachNode } from "./detach-node";
import { findDescendants } from "./find-descendants";
import { printControlValue } from "./print-control-value";
import { readControlStyle } from "./read-control-style";
import { setTextValue } from "./set-text-value";

// Writes a value into a field's content control, as Oakcloud does: the first text keeps its run formatting, line breaks become Word
// line breaks, other text in the control is cleared, and the value prints in the case and date pattern the field's title asks for.
// A control showing placeholder text stops being one. False when the control has no text to write into.
export function writeControlValue(sdt: Element, value: string, isoDate?: string): boolean {
  const content = childNamed(sdt, "w:sdtContent");
  if (!content) return false;
  const texts = findDescendants(content, "w:t");
  const first = texts[0];
  if (!first) return false;
  const properties = childNamed(sdt, "w:sdtPr");
  const [firstLine = "", ...rest] = printControlValue(value, readControlStyle(sdt), isoDate).replace(/\r\n?/g, "\n").split("\n");
  for (const name of ["w:br", "w:cr"]) {
    for (const lineBreak of findDescendants(content, name)) {
      if (lineBreak.attribs["w:type"] !== "page") detachNode(lineBreak);
    }
  }
  setTextValue(first, firstLine);
  for (const text of texts.slice(1)) setTextValue(text, "");
  let anchor: ChildNode = first;
  for (const line of rest) {
    const parent = anchor.parent;
    if (!parent) break;
    const lineBreak = new Element("w:br", {});
    const text = new Element("w:t", {});
    setTextValue(text, line);
    parent.children.splice(parent.children.indexOf(anchor) + 1, 0, lineBreak, text);
    lineBreak.parent = parent;
    text.parent = parent;
    anchor = text;
  }
  const placeholder = childNamed(properties, "w:showingPlcHdr");
  if (placeholder) detachNode(placeholder);
  return true;
}
