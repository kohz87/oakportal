import { parseDocument } from "htmlparser2";
import type { Element } from "domhandler";
import { htmlBlockNodes } from "./html-block-nodes";
import type { ResolutionPrototype } from "./resolution-prototype";

// The wording of a scope of work (HTML) as Word paragraphs and tables, set in the formatting of the slot it goes into.
export function htmlToWordBlocks(html: string, prototype: ResolutionPrototype): Element[] {
  return htmlBlockNodes(parseDocument(html).children, prototype);
}
