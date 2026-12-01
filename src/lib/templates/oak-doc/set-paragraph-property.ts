import { isTag, type Element } from "domhandler";
import { PARAGRAPH_PROPERTY_ORDER } from "./paragraph-property-order";

// Sets one property of a paragraph's properties (w:pPr) in the place Word expects it, replacing the same property if it is there.
export function setParagraphProperty(properties: Element, property: Element): void {
  properties.children = properties.children.filter((child) => !(isTag(child) && child.name === property.name));
  const position = PARAGRAPH_PROPERTY_ORDER.indexOf(property.name);
  const at = properties.children.findIndex((child) => isTag(child) && PARAGRAPH_PROPERTY_ORDER.indexOf(child.name) > position);
  properties.children.splice(at < 0 ? properties.children.length : at, 0, property);
  property.parent = properties;
}
