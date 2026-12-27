import { collectTextBlocks } from "@/lib/templates/collect-text-blocks";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Every field a text names itself, in its words or in the rule of a section, in order; what the sections of the library in it name is not here.
export function textFieldKeys(doc: TiptapNode): string[] {
  const said = collectTextBlocks(doc).flatMap((text) => [...text.matchAll(FIELD_TOKEN)].map((match) => match[1]!));
  return [...new Set([...said, ...listSections(doc).flatMap(({ attrs }) => attrs.rule?.field ?? [])])];
}
