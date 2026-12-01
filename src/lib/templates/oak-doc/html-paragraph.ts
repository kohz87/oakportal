import { cloneNode, isTag, type Element } from "domhandler";
import type { ResolutionPrototype } from "./resolution-prototype";
import { setParagraphProperty } from "./set-paragraph-property";
import { wordElement } from "./word-element";

export type HtmlParagraphOptions = {
  // Left indent in twips, and how far the first line hangs back from it (a list item's marker).
  indent?: number;
  hanging?: number;
  align?: "left" | "center" | "right" | "both";
  keepNext?: boolean;
  pageBreakBefore?: boolean;
};

// One paragraph of agreement wording in the slot's paragraph formatting (its font, spacing and alignment), with the indent, alignment and
// page break the wording asks for.
export function htmlParagraph(prototype: ResolutionPrototype, runs: Element[], options: HtmlParagraphOptions = {}): Element {
  const properties = prototype.paragraphProperties ? cloneNode(prototype.paragraphProperties, true) : wordElement("w:pPr");
  properties.children = properties.children.filter((child) => !(isTag(child) && ["w:sectPr", "w:pPrChange", "w:numPr", "w:pageBreakBefore"].includes(child.name)));
  if (options.indent !== undefined) setParagraphProperty(properties, wordElement("w:ind", { "w:left": String(options.indent), ...(options.hanging ? { "w:hanging": String(options.hanging) } : {}) }));
  if (options.align) setParagraphProperty(properties, wordElement("w:jc", { "w:val": options.align }));
  if (options.keepNext) setParagraphProperty(properties, wordElement("w:keepNext"));
  if (options.pageBreakBefore) setParagraphProperty(properties, wordElement("w:pageBreakBefore"));
  return wordElement("w:p", {}, properties.children.length > 0 ? [properties, ...runs] : runs);
}
