import { dropDoubledStop } from "@/lib/templates/drop-doubled-stop";
import { Element, cloneNode, isTag, type ParentNode } from "domhandler";
import { ValidationError } from "@/lib/errors";
import { childNamed } from "./child-named";
import { detachNode } from "./detach-node";
import { findDescendants } from "./find-descendants";
import { followingText } from "./following-text";
import { isItemFieldTag } from "./is-item-field-tag";
import { nextControlId } from "./next-control-id";
import type { OakDocCondition, OakDocItem } from "./oak-doc-types";
import { reseedCopy } from "./reseed-copy";
import { resolveConditions } from "./resolve-conditions";
import { sdtPropertyVal } from "./sdt-property-val";
import { unwrapSdt } from "./unwrap-sdt";
import { writeControlValue } from "./write-control-value";

// Repeats each repeating section (a block control tagged "repeat.directors" and so on) once per item, filling the item's fields and
// resolving the conditions that test them. A section with no items is removed. Sections whose tag has no entry in `items` are left
// alone. Returns the item field tags inside the copies that Oakportal has no value for: they print blank. Throws when a condition inside a copy tests an item field
// Oakportal has no data for (a shareholder being a company, say).
export function resolveRepeaters(
  root: ParentNode,
  items: Readonly<Record<string, OakDocItem[]>>,
  definitions: ReadonlyMap<string, OakDocCondition>,
): string[] {
  const blanked = new Set<string>();
  const unresolvedConditions = new Set<string>();
  let controlId = nextControlId(root);
  let hex = 0x10000000;
  const taken = new Set(findDescendants(root, "w:p").map((paragraph) => paragraph.attribs["w14:paraId"]));
  const nextHex = () => {
    let text: string;
    do {
      hex += 1;
      text = hex.toString(16).toUpperCase().padStart(8, "0");
    } while (taken.has(text));
    return text;
  };
  const sections = findDescendants(root, "w:sdt").filter(
    (sdt) => Object.hasOwn(items, sdtPropertyVal(sdt, "tag")) && childNamed(childNamed(sdt, "w:sdtPr"), "w15:repeatingSection") !== undefined,
  );
  for (const section of sections) {
    const parent = section.parent;
    const itemControl = childNamed(section, "w:sdtContent")?.children.find(
      (child) => isTag(child) && child.name === "w:sdt" && childNamed(childNamed(child, "w:sdtPr"), "w15:repeatingSectionItem") !== undefined,
    );
    const body = itemControl && isTag(itemControl) ? childNamed(itemControl, "w:sdtContent") : undefined;
    if (!parent || !body) continue;
    const tag = sdtPropertyVal(section, "tag");
    for (const person of Object.hasOwn(items, tag) ? (items[tag] ?? []) : []) {
      const copy = new Element("w:sdtContent", {}, body.children.map((child) => cloneNode(child, true)));
      for (const child of copy.children) {
        child.parent = copy;
        reseedCopy(child, () => String(controlId++), nextHex);
      }
      // A condition on a field the person has no value for cannot be decided: it is reported, never guessed.
      for (const field of resolveConditions(copy, definitions, person.values, { defer: (name) => !isItemFieldTag(name) })) unresolvedConditions.add(field);
      for (const sdt of findDescendants(copy, "w:sdt").reverse()) {
        const tag = sdtPropertyVal(sdt, "tag");
        if (!tag) continue;
        const known = Object.hasOwn(person.values, tag);
        // A field Oakportal holds no record of (a shareholder's address, say) prints blank and is reported as left blank.
        if (!known && !isItemFieldTag(tag)) continue;
        if (!known) blanked.add(tag);
        const value = known ? (person.values[tag] ?? "") : "";
        if (writeControlValue(sdt, person.dates[tag] ? value : dropDoubledStop(value, followingText(sdt)), person.dates[tag])) unwrapSdt(sdt);
      }
      const moved = [...copy.children];
      for (const node of moved) node.parent = parent;
      parent.children.splice(parent.children.indexOf(section), 0, ...moved);
    }
    detachNode(section);
  }
  if (unresolvedConditions.size > 0) {
    throw new ValidationError("This Word template has conditions on fields Oakportal has no data for yet: " + [...unresolvedConditions].sort().join(", ") + ".");
  }
  return [...blanked].sort();
}
