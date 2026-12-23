import { parseResolutionItems } from "@/lib/templates/oak-doc/parse-resolution-items";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { RepeatRow } from "./repeat-row";
import { repeatListTag } from "./repeat-list-tag";

// The entries a repeated section prints, from the template data: people under the list's tag, resolutions from the text typed for them.
// A list that is not in the data has no entries, and neither has a section that does not repeat.
export function readRepeatRows(attrs: Pick<SectionAttrs, "id" | "title" | "repeat" | "posts">, data: Record<string, unknown>): readonly RepeatRow[] {
  if (attrs.repeat === "resolutions") {
    const typed = data["resolution.items"];
    const { sections } = parseResolutionItems(typeof typed === "string" ? typed : "");
    return sections.map(({ heading, body }, index) => ({ key: String(index + 1), values: { "resolution.heading": heading, "resolution.wording": body } }));
  }
  const rows = data[repeatListTag(attrs) ?? ""];
  return Array.isArray(rows) ? (rows as RepeatRow[]) : [];
}
