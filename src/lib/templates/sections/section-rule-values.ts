import { formatTokenValue } from "@/lib/templates/format-token-value";
import { lookupPath } from "@/lib/templates/lookup-path";
import type { SectionAttrs } from "./oak-node-schemas";

// The values the rules of these sections test, read from the template data exactly as a {{field}} is printed. A field with no value is left out.
export function sectionRuleValues(sections: readonly { attrs: SectionAttrs }[], data: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(
    sections.flatMap(({ attrs: { rule } }) => {
      const text = rule ? formatTokenValue(lookupPath({ data, aliases: {} }, rule.field)) : null;
      return rule && text !== null ? [[rule.field, text]] : [];
    }),
  );
}
