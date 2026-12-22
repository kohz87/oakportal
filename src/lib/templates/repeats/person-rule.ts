import type { SectionAttrs, SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";

// The rule that says for whom a repeated section prints ("if this director is a company"), or null. It is a rule that tests one entry of the
// section's own list. It never decides whether the section is used, so it works beside "required", and it asks nobody anything.
export function personRule({ repeat, rule }: Pick<SectionAttrs, "repeat" | "rule">): SectionRule | null {
  if (!repeat || !rule) return null;
  return REPEAT_ITEM_NAMES[repeat].includes(rule.field.split(".")[0] ?? "") ? rule : null;
}
