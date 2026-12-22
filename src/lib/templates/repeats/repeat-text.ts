import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { personRule } from "./person-rule";
import { personRuleText } from "./person-rule-text";
import { REPEAT_LABELS } from "./repeat-labels";

// For whom a section prints, in words: "for each director, companies only". Null for a section that does not repeat.
export function repeatText(attrs: Pick<SectionAttrs, "repeat" | "rule">): string | null {
  if (!attrs.repeat) return null;
  const rule = personRule(attrs);
  return "for " + REPEAT_LABELS[attrs.repeat] + (rule ? ", " + personRuleText(rule) : "");
}
