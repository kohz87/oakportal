import type { ChildNode, Element } from "domhandler";
import { childNamed } from "./child-named";

// Replaces a content control by what is inside it. Returns the nodes that took its place.
export function unwrapSdt(sdt: Element): ChildNode[] {
  const parent = sdt.parent;
  const inner = childNamed(sdt, "w:sdtContent")?.children ?? [];
  if (!parent) return [];
  const index = parent.children.indexOf(sdt);
  if (index < 0) return [];
  const moved = [...inner];
  for (const node of moved) node.parent = parent;
  parent.children.splice(index, 1, ...moved);
  sdt.parent = null;
  return moved;
}
