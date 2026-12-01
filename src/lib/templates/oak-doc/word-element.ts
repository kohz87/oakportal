import { Element, type ChildNode } from "domhandler";

// A new Word element with its children attached.
export function wordElement(name: string, attribs: Record<string, string> = {}, children: ChildNode[] = []): Element {
  const element = new Element(name, attribs, children);
  for (const child of children) child.parent = element;
  return element;
}
