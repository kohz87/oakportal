import { blockLine } from "@/lib/templates/block-line";
import { blockText } from "@/lib/templates/block-text";
import { EACH_CLOSE_LINE, EACH_OPEN_LINE, FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { fieldLabel } from "@/lib/labels/field-label";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { listSections } from "./list-sections";
import { newSectionAttrs } from "./new-section-attrs";
import { OAK_SECTION } from "./oak-node-schemas";
import type { SectionNode } from "./sectioned-doc-schema";
import { trimTitle } from "./trim-title";

// A proposal to cut a template without sections at its headings, or null when there is nothing to cut. The cut is at the largest heading
// that is used at least twice (else the largest there is), never inside a repeat. Every section is required and no block changes, so the
// template still prints exactly the same.
export function splitByHeadings(doc: TiptapNode, makeId: () => string): SectionNode[] | null {
  const blocks = doc.content ?? [];
  if (listSections(doc).length > 0) return null;
  let depth = 0;
  const headings = blocks.flatMap((block, index) => {
    const line = blockLine(block);
    if (EACH_OPEN_LINE.test(line)) depth++;
    else if (EACH_CLOSE_LINE.test(line)) depth = Math.max(0, depth - 1);
    return block.type === "heading" && depth === 0 && blockText(block).trim() !== "" ? [{ index, level: Number(block.attrs?.level) || 1 }] : [];
  });
  const levels = [...new Set(headings.map((heading) => heading.level))].sort((a, b) => a - b);
  const level = levels.find((one) => headings.filter((heading) => heading.level === one).length > 1) ?? levels[0];
  const cuts = headings.filter((heading) => heading.level === level).map((heading) => heading.index);
  // Blank lines before the first heading stay with it.
  const starts = blocks.slice(0, cuts[0]).every(isBlankBlock) ? [0, ...cuts.slice(1)] : [0, ...cuts];
  if (cuts.length === 0 || starts.length < 2) return null;
  return starts.map((start, i) => {
    const content = blocks.slice(start, starts[i + 1]);
    const named = content.find((block) => block.type === "heading" && blockText(block).trim() !== "");
    const title = named ? trimTitle(blockText(named).replace(FIELD_TOKEN, (_token, key: string) => fieldLabel(key))) : "";
    return { type: OAK_SECTION, attrs: newSectionAttrs(makeId(), title || "Opening", "required"), content };
  });
}
