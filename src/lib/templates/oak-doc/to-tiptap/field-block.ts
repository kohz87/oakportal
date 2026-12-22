import { cloneNode, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { wordElement } from "@/lib/templates/oak-doc/word-element";
import type { Block, Converter, Scope } from "./convert-types";
import { wordParagraph } from "./word-paragraph";


// A field control around whole paragraphs: Word prints the value in the first one and clears the rest, so it is one paragraph with the
// field in it, set as the first one is.
export function fieldBlock(cx: Converter, sdt: Element, scope: Scope): Block[] {
  const properties = childNamed(findDescendants(sdt, "w:p")[0], "w:pPr");
  // The control moves into a paragraph of its own; its place in the tree is not needed again.
  const paragraph = wordElement("w:p", {}, properties ? [cloneNode(properties, true)] : []);
  paragraph.children.push(sdt);
  return [wordParagraph(cx, paragraph, scope)];
}
