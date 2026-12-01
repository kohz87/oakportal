import { isTag, type ParentNode } from "domhandler";
import { childNamed } from "./child-named";
import { findDescendants } from "./find-descendants";
import type { OakDocPersonFieldSlot } from "./person-field-types";
import { sdtPropertyVal } from "./sdt-property-val";

// Every per-person field ("item.<key>") control below the root, with the repeating section it sits in. A control outside any section
// has no people to answer for and is left out.
export function findPersonFieldSlots(root: ParentNode): OakDocPersonFieldSlot[] {
  const found = new Map<string, OakDocPersonFieldSlot>();
  for (const sdt of findDescendants(root, "w:sdt")) {
    const tag = sdtPropertyVal(sdt, "tag");
    if (!tag.startsWith("item.") || tag.length === 5) continue;
    let node: ParentNode | null = sdt.parent;
    while (node && !(isTag(node) && node.name === "w:sdt" && childNamed(childNamed(node, "w:sdtPr"), "w15:repeatingSection") !== undefined)) node = node.parent;
    if (!node || !isTag(node)) continue;
    const section = sdtPropertyVal(node, "tag");
    if (section) found.set(section + "|" + tag, { section, key: tag.slice(5) });
  }
  return [...found.values()];
}
