import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { makePersonCopy } from "./make-person-copy";

// What a copy of a repeated section says for anybody at all, whatever its rule per person: for telling what was rewritten since.
export function makePatternCopy(pattern: SectionNode): SectionNode {
  return makePersonCopy({ ...pattern, attrs: { ...pattern.attrs, rule: null } }, { key: "-", idKey: null, fields: {} }) ?? pattern;
}
