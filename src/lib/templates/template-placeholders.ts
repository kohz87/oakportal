import { collectTextBlocks } from "./collect-text-blocks";
import { extractPlaceholders, type PlaceholderRef } from "./extract-placeholders";
import type { TiptapNode } from "./tiptap-types";

// Every field and partial reference in a template, in first-seen order, without repeats.
// Stored in DocumentTemplate.placeholders.
export function templatePlaceholders(doc: TiptapNode): PlaceholderRef[] {
  const seen = new Map<string, PlaceholderRef>();
  for (const text of collectTextBlocks(doc)) {
    for (const ref of extractPlaceholders(text)) {
      seen.set(ref.type + ":" + ref.key, ref);
    }
  }
  return [...seen.values()];
}
