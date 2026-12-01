import type { ParentNode } from "domhandler";
import { CONDITION_TAG_PREFIX } from "./condition-tag";
import { detachNode } from "./detach-node";
import { evaluateCondition } from "./evaluate-condition";
import { findDescendants } from "./find-descendants";
import type { OakDocCondition } from "./oak-doc-types";
import { sdtPropertyVal } from "./sdt-property-val";
import { unwrapSdt } from "./unwrap-sdt";

export type ResolveConditionsOptions = {
  // A field answered later (a repeating section's own fields): its conditions are left in place.
  defer?: (field: string) => boolean;
  // A field that counts as blank when it has no value (a section's field outside any section).
  blank?: (field: string) => boolean;
};

// Resolves the condition blocks below the root: a block whose condition holds is replaced by its content, any other is removed.
// Returns the fields conditions test that have no value.
export function resolveConditions(
  root: ParentNode,
  definitions: ReadonlyMap<string, OakDocCondition>,
  values: Readonly<Record<string, string>>,
  options: ResolveConditionsOptions = {},
): string[] {
  const unresolved = new Set<string>();
  const attached = (node: { parent: ParentNode | null }): boolean => {
    let current: ParentNode | null = node.parent;
    while (current) {
      if (current === root) return true;
      current = current.parent;
    }
    return false;
  };
  for (const sdt of findDescendants(root, "w:sdt")) {
    const tag = sdtPropertyVal(sdt, "tag");
    if (!tag.startsWith(CONDITION_TAG_PREFIX) || !attached(sdt)) continue;
    const condition = definitions.get(tag.slice(CONDITION_TAG_PREFIX.length));
    if (!condition) continue;
    const known = Object.prototype.hasOwnProperty.call(values, condition.field);
    if (!known && options.defer?.(condition.field)) continue;
    if (!known && !options.blank?.(condition.field)) {
      unresolved.add(condition.field);
      continue;
    }
    if (evaluateCondition(condition, values)) unwrapSdt(sdt);
    else detachNode(sdt);
  }
  return [...unresolved].sort();
}
