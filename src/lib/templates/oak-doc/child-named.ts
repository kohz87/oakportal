import { isTag, type Element, type ParentNode } from "domhandler";

// The first direct child element with this name, if any.
export function childNamed(parent: ParentNode | undefined, name: string): Element | undefined {
  return parent?.children.find((child): child is Element => isTag(child) && child.name === name);
}
