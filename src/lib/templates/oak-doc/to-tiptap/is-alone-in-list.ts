import { isTag, type Element, type ParentNode } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";

const NO_TEXT = /^w:(?:\w+Pr|bookmarkStart|bookmarkEnd|proofErr|permStart|permEnd)$/;

// True when a control holds everything that a repeating section repeats: nothing stands beside it, or beside what it is in, up to the
// repeated item.
export function isAloneInList(control: Element): boolean {
  let node: Element = control;
  for (;;) {
    const parent: ParentNode | null = node.parent;
    if (!parent || !isTag(parent)) return false;
    if (parent.children.some((child) => isTag(child) && child !== node && !NO_TEXT.test(child.name))) return false;
    if (parent.name === "w:sdt" && childNamed(childNamed(parent, "w:sdtPr"), "w15:repeatingSectionItem")) return true;
    node = parent;
  }
}
