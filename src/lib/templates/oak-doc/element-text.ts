import { isText, type Element } from "domhandler";
import { decodeXmlText } from "./decode-xml-text";
import { findDescendants } from "./find-descendants";

// The text of a content control or run: every w:t below it, joined, as plain text.
export function elementText(element: Element): string {
  return findDescendants(element, "w:t")
    .map((node) => decodeXmlText(node.children.filter(isText).map((text) => text.data).join("")))
    .join("");
}
