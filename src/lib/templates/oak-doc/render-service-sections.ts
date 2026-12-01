import { isTag, type Element } from "domhandler";
import { childNamed } from "./child-named";
import { findDescendants } from "./find-descendants";
import { htmlParagraph } from "./html-paragraph";
import { htmlToWordBlocks } from "./html-to-word-blocks";
import type { OakDocAgreementService } from "./oak-doc-agreement-types";
import { resolutionPrototype } from "./resolution-prototype";
import { setParagraphProperty } from "./set-paragraph-property";
import { wordElement } from "./word-element";

// The services of an engagement letter as Word paragraphs, set in the slot's own formatting (the slot's first paragraph and run are the
// model). Each service after the first starts on a new page; if the slot's own paragraph breaks the page, every service does, the first too.
export function renderServiceSections(slot: Element, services: readonly OakDocAgreementService[]): Element[] {
  const prototype = resolutionPrototype(slot);
  const model = childNamed(findDescendants(slot, "w:p")[0], "w:pPr");
  const breakProperty = childNamed(model, "w:pageBreakBefore");
  const everyService = breakProperty !== undefined && !["0", "false", "off"].includes(breakProperty.attribs["w:val"] ?? "");
  const made: Element[] = [];
  services.forEach((service, index) => {
    const blocks = htmlToWordBlocks(service.html, prototype);
    if (blocks.length === 0) blocks.push(htmlParagraph(prototype, []));
    if (index > 0 || everyService) {
      const first = blocks[0] as Element;
      if (first.name !== "w:p") blocks.unshift(htmlParagraph(prototype, [], { pageBreakBefore: true }));
      else {
        const properties = childNamed(first, "w:pPr") ?? wordElement("w:pPr");
        if (!properties.parent) {
          properties.parent = first;
          first.children.unshift(properties);
        }
        setParagraphProperty(properties, wordElement("w:pageBreakBefore"));
      }
    }
    made.push(...blocks.filter((block) => isTag(block)));
  });
  return made;
}
