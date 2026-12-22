import type { FieldUse } from "./fields-by-section";
import type { SectionAttrs } from "./oak-node-schemas";

// The fields a document prints whatever is ticked: in text outside the sections, or in a required one.
export function certainFieldKeys(uses: readonly FieldUse[], sections: readonly { attrs: SectionAttrs }[]): string[] {
  const required = new Set(sections.filter(({ attrs }) => attrs.use === "required").map(({ attrs }) => attrs.id));
  return uses.filter((use) => use.always || use.sections.some((id) => required.has(id))).map((use) => use.key);
}
