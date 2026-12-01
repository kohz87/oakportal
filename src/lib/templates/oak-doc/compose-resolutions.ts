import type { ParentNode } from "domhandler";
import { buildResolutionNodes } from "./build-resolution-nodes";
import { findDescendants } from "./find-descendants";
import { parseResolutionItems } from "./parse-resolution-items";
import { resolutionPrototype } from "./resolution-prototype";
import { sdtPropertyVal } from "./sdt-property-val";

// Replaces the numbered-resolutions slot (the block control tagged "resolution.items") with the resolutions typed in the wizard, as
// Oakcloud does. The slot's first paragraph and run are the formatting prototype, so the template owns the font, spacing and alignment.
// Returns false when there is no slot or nothing was typed (the slot is then left as it is).
export function composeResolutions(root: ParentNode, text: string): boolean {
  const parsed = parseResolutionItems(text);
  if (parsed.sections.length === 0) return false;
  const slots = findDescendants(root, "w:sdt").filter((sdt) => sdtPropertyVal(sdt, "tag") === "resolution.items" && sdt.parent);
  for (const slot of slots) {
    const parent = slot.parent!;
    const made = buildResolutionNodes(resolutionPrototype(slot), parsed);
    for (const node of made) node.parent = parent;
    parent.children.splice(parent.children.indexOf(slot), 1, ...made);
    slot.parent = null;
  }
  return slots.length > 0;
}
