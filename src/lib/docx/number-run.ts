import { Tab, TextRun } from "docx";
import type { Element } from "domhandler";
import { textOf } from "./text-of";
import type { RunStyle } from "./types";

// The number before a clause or heading (number-text.ts): its text and a tab, which brings the words to the paragraph's left margin. Null for any other
// element.
export function numberRun(el: Element, style: RunStyle): TextRun | null {
  if (el.name !== "span" || !/(^|;)\s*display:\s*inline-block/i.test(el.attribs.style ?? "")) return null;
  return new TextRun({ ...style, underline: style.underline ? {} : undefined, children: [textOf(el).trim(), new Tab()] });
}
