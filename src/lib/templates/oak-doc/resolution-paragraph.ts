import { cloneNode, isTag, type Element } from "domhandler";
import type { ResolutionPrototype } from "./resolution-prototype";
import { wordElement } from "./word-element";

const HEADING_TAB_TWIPS = "720";
const BEFORE_TABS = ["w:suppressAutoHyphens", "w:spacing", "w:ind", "w:contextualSpacing", "w:jc", "w:rPr"];

// One paragraph of the resolutions in the slot's paragraph formatting. A heading keeps with the next paragraph and has a tab stop at
// half an inch, and drops the slot's indent, so its text lines up after "1.<tab>".
export function resolutionParagraph(prototype: ResolutionPrototype, heading: boolean, runs: Element[]): Element {
  const headingExtras = () => [wordElement("w:keepNext"), wordElement("w:tabs", {}, [wordElement("w:tab", { "w:val": "left", "w:pos": HEADING_TAB_TWIPS })])];
  let properties: Element | null = null;
  if (prototype.paragraphProperties) {
    properties = cloneNode(prototype.paragraphProperties, true);
    properties.children = properties.children.filter(
      (child) => !(isTag(child) && (["w:sectPr", "w:pPrChange", "w:numPr"].includes(child.name) || (heading && child.name === "w:ind"))),
    );
    if (heading) {
      const at = properties.children.findIndex((child) => isTag(child) && BEFORE_TABS.includes(child.name));
      const extras = headingExtras();
      properties.children.splice(at < 0 ? properties.children.length : at, 0, ...extras);
      for (const node of extras) node.parent = properties;
    }
  } else if (heading) {
    properties = wordElement("w:pPr", {}, headingExtras());
  }
  return wordElement("w:p", {}, properties && properties.children.length > 0 ? [properties, ...runs] : runs);
}
