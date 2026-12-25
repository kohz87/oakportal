import { parseResolutionItems } from "@/lib/templates/oak-doc/parse-resolution-items";
import { literalText } from "./literal-text";
import type { ResolutionList } from "./resolution-list-schema";

// The resolutions of a text with "## HEADING" lines, as drafts of before the list, agents and automations give them. A text without such a line is one resolution without a
// heading, so nothing that was typed is lost. Its words print as they were typed: what looks like a field in them is none. Null for a blank text.
export function resolutionsFromText(text: string): ResolutionList | null {
  if (text.trim() === "") return null;
  const { subject, sections } = parseResolutionItems(text);
  if (sections.length === 0) return { subject: "", items: [{ id: "typed-1", kind: "CUSTOM", heading: "", body: literalText(text.trim()) }] };
  return {
    subject: literalText(subject),
    items: sections.map(({ heading, body }, at) => ({ id: "typed-" + (at + 1), kind: "CUSTOM", heading: literalText(heading), body: literalText(body) })),
  };
}
