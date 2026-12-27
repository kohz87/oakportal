import { wholeRule } from "../repeats/whole-rule";
import type { SectionTicks } from "../sections/decide-sections";
import { isSectionNode } from "../sections/is-section-node";
import { headIds } from "../sections/parts/head-ids";
import type { TiptapNode } from "../tiptap-types";

// A text without its sections that nobody prints: switched off by somebody (ticks), or off in the template with no rule that can switch them on. A part of a numbered section goes with its heading (decide-sections.ts).
// The same object when there is none.
export function withoutOffSections(doc: TiptapNode, ticks: SectionTicks = {}): TiptapNode {
  const sections = (doc.content ?? []).filter(isSectionNode).map(({ attrs }) => attrs);
  const heads = headIds(sections);
  const off = new Set(sections.flatMap((attrs) => (attrs.use !== "required" && !(Object.hasOwn(ticks, attrs.id) ? ticks[attrs.id] : attrs.use !== "off" || wholeRule(attrs)) ? [attrs.id] : [])));
  return off.size === 0 ? doc : { ...doc, content: doc.content!.filter((block) => !isSectionNode(block) || !off.has(heads.get(block.attrs.id)!)) };
}
