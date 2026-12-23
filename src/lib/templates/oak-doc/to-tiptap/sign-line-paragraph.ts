import { isTag, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { elementText } from "@/lib/templates/oak-doc/element-text";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { runMarks } from "./run-marks";

// The paragraph a Word signature marker is all of, when it shows a line of underscores or nothing: that is the place to sign, and it can stand just there. Null for one inside other words, one that shows words, and a line a template cannot hold (signature-place-schema.ts): with spaces beside it, in letters of two kinds, or too long.
export function signLineParagraph(marker: Element): Element | null {
  let holder = marker.parent;
  while (holder && isTag(holder) && !["w:p", "w:tc", "w:txbxContent"].includes(holder.name)) holder = holder.parent;
  const inside = childNamed(marker, "w:sdtContent")?.children.filter(isTag) ?? [];
  const found = holder && isTag(holder) && holder.name === "w:p" ? holder : inside.length === 1 && inside[0]!.name === "w:p" ? inside[0]! : null;
  if (!found || !/^(?:_{1,200}|\s*)$/.test(elementText(found))) return null;
  const looks = findDescendants(found, "w:r").filter((one) => elementText(one).includes("_")).map((one) => [...runMarks(childNamed(one, "w:rPr"), new Set())].sort().join());
  if (new Set(looks).size > 1) return null;
  const others = findDescendants(found, "w:sdt").filter((one) => one !== marker).length + ["w:br", "w:drawing", "w:pict", "w:object"].flatMap((name) => findDescendants(found, name)).length;
  return others + findDescendants(found, "w:tab").filter((one) => one.parent && isTag(one.parent) && one.parent.name === "w:r").length === 0 ? found : null;
}
