import { collectTextBlocks } from "./collect-text-blocks";
import { EACH_OPEN_LINE } from "./placeholder-token";
import type { TiptapNode } from "./tiptap-types";

// The item names introduced by repeat blocks (the "officer" in {{#each officers as officer}}).
export function repeatAliases(doc: TiptapNode): Set<string> {
  const aliases = new Set<string>();
  for (const text of collectTextBlocks(doc)) {
    const match = EACH_OPEN_LINE.exec(text.trim());
    if (match?.[2]) aliases.add(match[2]);
  }
  return aliases;
}
