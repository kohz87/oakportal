import type { Element } from "domhandler";
import { setTextValue } from "./set-text-value";
import { wordElement } from "./word-element";

// One table cell of the standard fee table: some text (bold or underlined if asked) in a cell of the given width, spanning columns if asked.
export function wordTableCell(input: { width: number; text: string; bold?: boolean; underline?: boolean; span?: number }): Element {
  const properties = [wordElement("w:tcW", { "w:w": String(input.width), "w:type": "dxa" })];
  if (input.span && input.span > 1) properties.push(wordElement("w:gridSpan", { "w:val": String(input.span) }));
  const marks = [...(input.bold ? [wordElement("w:b")] : []), ...(input.underline ? [wordElement("w:u", { "w:val": "single" })] : [])];
  const text = wordElement("w:t");
  setTextValue(text, input.text);
  const run = wordElement("w:r", {}, [...(marks.length > 0 ? [wordElement("w:rPr", {}, marks)] : []), text]);
  return wordElement("w:tc", {}, [wordElement("w:tcPr", {}, properties), wordElement("w:p", {}, input.text === "" ? [] : [run])]);
}
