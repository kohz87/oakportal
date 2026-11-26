import { collectTextBlocks } from "./collect-text-blocks";
import { extractPlaceholders } from "./extract-placeholders";
import type { TiptapNode } from "./tiptap-types";

// The partial reference names used in a template document, without repeats.
export function templatePartialKeys(doc: TiptapNode): string[] {
  const keys = new Set<string>();
  for (const text of collectTextBlocks(doc)) {
    for (const ref of extractPlaceholders(text)) {
      if (ref.type === "partial") keys.add(ref.key);
    }
  }
  return [...keys];
}
