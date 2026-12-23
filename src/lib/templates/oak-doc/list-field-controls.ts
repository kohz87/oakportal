import { Element, type ParentNode } from "domhandler";
import { CONDITION_TAG_PREFIX } from "./condition-tag";
import { findDescendants } from "./find-descendants";
import type { OakDocCondition } from "./oak-doc-types";
import { readControlStyle } from "./read-control-style";
import type { TitleOptions } from "./read-title-options";
import { sdtPropertyVal } from "./sdt-property-val";

// One place a Word file prints a field: how, and the conditions of the blocks it stands in (all must hold for it to print).
export type FieldControl = { tag: string; style: TitleOptions; conditions: OakDocCondition[] };

// Every field control below the root. Condition blocks are not fields; what stands in one names its condition.
export function listFieldControls(root: ParentNode, definitions: ReadonlyMap<string, OakDocCondition>): FieldControl[] {
  return findDescendants(root, "w:sdt").flatMap((sdt) => {
    const tag = sdtPropertyVal(sdt, "tag");
    if (!tag || tag.startsWith(CONDITION_TAG_PREFIX)) return [];
    const conditions: OakDocCondition[] = [];
    for (let above: ParentNode | null = sdt.parent; above; above = above.parent) {
      if (!(above instanceof Element) || above.name !== "w:sdt") continue;
      const block = sdtPropertyVal(above, "tag");
      const condition = block.startsWith(CONDITION_TAG_PREFIX) ? definitions.get(block.slice(CONDITION_TAG_PREFIX.length)) : undefined;
      if (condition) conditions.push(condition);
    }
    return [{ tag, style: readControlStyle(sdt), conditions }];
  });
}
