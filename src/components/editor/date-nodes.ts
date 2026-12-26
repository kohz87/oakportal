import type { JSONContent } from "@tiptap/react";
import type { ASKED_DATE_LOOKS } from "@/lib/templates/field-look/asked-date-looks";
import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { textNode } from "./text-node";

// A date field as it goes into the text: one place of it for each pattern of the look, with the words between them.
export function dateNodes(key: string, look: (typeof ASKED_DATE_LOOKS)[number]): JSONContent[] {
  return look.map((part) => ("words" in part ? textNode(part.words) : { ...textNode("{{" + key + "}}"), marks: [{ type: FIELD_LOOK, attrs: { date: part.pattern, letterCase: null, paragraphs: false } }] }));
}
