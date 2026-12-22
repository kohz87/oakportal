import { extractPlaceholders, type PlaceholderRef } from "./extract-placeholders";
import { collectTextBlocks } from "./collect-text-blocks";
import { repeatAliases } from "./repeat-aliases";
import type { TiptapNode } from "./tiptap-types";

// The field keys a person fills in: tokens that are not repeat-item fields ("officer.name") and not partials.
// Stored in DocumentTemplate.placeholders; the generation batch asks for the ones the company does not supply.
// aliases: the repeat item names, when doc is only a part of the template.
export function templateFieldRefs(doc: TiptapNode, aliases: ReadonlySet<string> = repeatAliases(doc)): PlaceholderRef[] {
  const seen = new Map<string, PlaceholderRef>();
  for (const text of collectTextBlocks(doc)) {
    for (const ref of extractPlaceholders(text)) {
      if (ref.type !== "field") continue;
      const head = ref.key.split(".")[0] ?? ref.key;
      if (aliases.has(head)) continue;
      seen.set(ref.key, ref);
    }
  }
  return [...seen.values()];
}
