import type { Schema } from "@tiptap/pm/model";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { makePatternCopy } from "@/lib/live-doc/people/make-pattern-copy";
import { textBlockKey } from "./text-block-key";

// How every line of the document read when it was made, sections that were off too, and what a copy for somebody added later says.
export function madeTextKeys(schema: Schema, { doc, state }: LiveDocument): Set<string> {
  const keys = new Set<string>();
  for (const json of [...(doc.content ?? []), ...Object.values(state.sections).flatMap((section) => [section.pattern && makePatternCopy(section.pattern), section.parked].filter((one) => one !== null))]) {
    const node = schema.nodeFromJSON(json);
    if (node.isTextblock) keys.add(textBlockKey(node));
    node.descendants((child) => void (child.isTextblock && keys.add(textBlockKey(child))));
  }
  return keys;
}
