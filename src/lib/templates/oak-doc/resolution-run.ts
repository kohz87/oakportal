import { cloneNode, isTag, type ChildNode, type Element } from "domhandler";
import type { ResolutionPrototype } from "./resolution-prototype";
import { wordElement } from "./word-element";

// One run of the resolutions in the slot's run formatting, optionally bold (the bold goes after any style and font).
export function resolutionRun(prototype: ResolutionPrototype, children: ChildNode[], bold: boolean): Element {
  const properties = prototype.runProperties ? cloneNode(prototype.runProperties, true) : wordElement("w:rPr");
  if (bold) {
    const at = properties.children.findIndex((child) => !(isTag(child) && ["w:rStyle", "w:rFonts"].includes(child.name)));
    const b = wordElement("w:b");
    b.parent = properties;
    properties.children.splice(at < 0 ? properties.children.length : at, 0, b);
  }
  return wordElement("w:r", {}, properties.children.length > 0 ? [properties, ...children] : children);
}
