import { blockLine } from "@/lib/templates/block-line";
import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The reference name of the standard clause a section consists of, or null when it has text of its own (or none).
export function sectionClause(section: TiptapNode): string | null {
  const [only, ...more] = (section.content ?? []).filter((block) => !isBlankBlock(block));
  return only && more.length === 0 ? (PARTIAL_LINE.exec(blockLine(only))?.[1] ?? null) : null;
}
