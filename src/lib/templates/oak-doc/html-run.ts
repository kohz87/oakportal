import { cloneNode, isTag, type ChildNode, type Element } from "domhandler";
import type { ResolutionPrototype } from "./resolution-prototype";
import { setTextValue } from "./set-text-value";
import { wordElement } from "./word-element";

export type HtmlMarks = { bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean };

const AFTER_FONTS = ["w:rStyle", "w:rFonts"];
const AFTER_SIZE = ["w:sz", "w:szCs", "w:highlight"];

// One run of agreement wording: some text (or a line break) in the slot's run formatting, with the marks the wording asks for. Bold, italic
// and strike-through go after the style and font, underline after the size, where Word expects them.
export function htmlRun(prototype: ResolutionPrototype, content: { text: string } | { lineBreak: true }, marks: HtmlMarks): Element {
  const properties = prototype.runProperties ? cloneNode(prototype.runProperties, true) : wordElement("w:rPr");
  const place = (name: string, after: (child: ChildNode) => boolean) => {
    if (properties.children.some((child) => isTag(child) && child.name === name)) return;
    const element = wordElement(name);
    let at = 0;
    properties.children.forEach((child, index) => {
      if (after(child)) at = index + 1;
    });
    element.parent = properties;
    properties.children.splice(at, 0, element);
  };
  const named = (names: string[]) => (child: ChildNode) => isTag(child) && names.includes(child.name);
  if (marks.strike) place("w:strike", named([...AFTER_FONTS, "w:b", "w:bCs", "w:i", "w:iCs", "w:caps", "w:smallCaps"]));
  if (marks.italic) place("w:i", named([...AFTER_FONTS, "w:b", "w:bCs"]));
  if (marks.bold) place("w:b", named(AFTER_FONTS));
  if (marks.underline) {
    const element = wordElement("w:u", { "w:val": "single" });
    const at = properties.children.reduce((found, child, index) => (isTag(child) && [...AFTER_SIZE, "w:color", "w:spacing", "w:w", "w:kern", "w:position"].includes(child.name) ? index + 1 : found), 0);
    element.parent = properties;
    properties.children = properties.children.filter((child) => !(isTag(child) && child.name === "w:u"));
    properties.children.splice(at, 0, element);
  }
  let body: Element;
  if ("lineBreak" in content) body = wordElement("w:br");
  else {
    body = wordElement("w:t");
    setTextValue(body, content.text);
  }
  return wordElement("w:r", {}, properties.children.length > 0 ? [properties, body] : [body]);
}
