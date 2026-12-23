import { isTag, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { elementText } from "@/lib/templates/oak-doc/element-text";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";

// The paragraph a Word signature marker is all of, when it shows a line of underscores or nothing: that is the place to sign, and it can stand just there. Null for one inside other words, or one that shows words.
export function signLineParagraph(marker: Element): Element | null {
  let holder = marker.parent;
  while (holder && isTag(holder) && !["w:p", "w:tc", "w:txbxContent"].includes(holder.name)) holder = holder.parent;
  const inside = childNamed(marker, "w:sdtContent")?.children.filter(isTag) ?? [];
  const found = holder && isTag(holder) && holder.name === "w:p" ? holder : inside.length === 1 && inside[0]!.name === "w:p" ? inside[0]! : null;
  if (!found || !/^\s*_*\s*$/.test(elementText(found))) return null;
  const others = findDescendants(found, "w:sdt").filter((one) => one !== marker).length + ["w:br", "w:drawing", "w:pict", "w:object"].flatMap((name) => findDescendants(found, name)).length;
  return others + findDescendants(found, "w:tab").filter((one) => one.parent && isTag(one.parent) && one.parent.name === "w:r").length === 0 ? found : null;
}
