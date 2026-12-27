import { splitHeading } from "@/lib/templates/library/split-heading";
import { personRule } from "@/lib/templates/repeats/person-rule";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import type { SectionNode } from "../sectioned-doc-schema";
import { partIdOf } from "./part-id-of";

// A numbered section that prints for each person as its heading, which prints once, and a part of it for each of them. As it is when it has no heading, does not repeat, or is the place for resolutions,
// each of which has a heading. lines: how many of its first blocks are the heading, when that is known.
export function splitRepeated(node: SectionNode, lines?: number): [SectionNode, ...SectionNode[]] {
  const { repeat, posts, ...attrs } = node.attrs;
  const content = node.content ?? [];
  const count = lines ?? splitHeading(content, attrs.title).above.length;
  if (!attrs.numbered || !repeat || repeat === "resolutions" || count === 0 || count >= content.length) return [node];
  const { numberStop: _stop, ...own } = attrs;
  void _stop;
  return [
    { ...node, attrs: { ...attrs, rule: wholeRule(node.attrs), repeat: null }, content: content.slice(0, count) },
    { ...node, attrs: { ...own, id: partIdOf(attrs.id), rule: personRule(node.attrs), numbered: false, pageBreakBefore: false, repeat, ...(posts ? { posts } : {}), partOf: attrs.id }, content: content.slice(count) },
  ];
}
