import { blockLine } from "@/lib/templates/block-line";
import { clauseLine } from "@/lib/templates/clause-line";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import { readLetter } from "@/lib/templates/letter/read-letter";
import { stampLetter } from "@/lib/templates/letter/stamp-letter";
import { PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import { composeResolutions } from "@/lib/templates/resolutions/compose-resolutions";
import type { ResolutionClause } from "@/lib/templates/resolutions/resolution-clause";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import { trimTitle } from "@/lib/templates/sections/trim-title";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// A template with the resolutions it used to start with (DocumentTemplate.resolutionPreset) as sections of its own, in the place it had for them, and what is known about their questions.
// They are laid out by the same code that writes them into a document (compose-resolutions.ts), so the paper stays the same. One from the library follows it; one that can't be linked (a second
// one from the same section, whose questions are its own, or a Word file) is a copy of its text. One that is off stays, switched off.
export function presetAsSections(stored: TiptapNode, list: ResolutionList, clauses: ReadonlyMap<string, ResolutionClause>): { doc: TiptapNode; placeholders: unknown[] } {
  const doc = readLetter(stored);
  const made = composeResolutions(doc, list, clauses);
  const off = new Set(made.off);
  const linked = new Map<string, string>();
  for (const item of list.items) {
    const reference = item.kind === "PARTIAL" && !item.copy ? clauses.get(item.partialId)?.reference : undefined;
    if (reference && item.kind === "PARTIAL") linked.set(item.partialId, reference);
  }
  // The text that stands for a line of a composed resolution.
  const written = (block: TiptapNode, from: string | null): TiptapNode[] => {
    const name = PARTIAL_LINE.exec(blockLine(block))?.[1];
    const text = name === undefined ? undefined : made.partials.get(name);
    if (!text) return [block];
    return from === null ? (readLetter(text).content ?? []) : [clauseLine(from)];
  };
  const taken = new Set((doc.content ?? []).flatMap((node) => (isSectionNode(node) ? [node.attrs.id] : [])));
  const before = new Set(doc.content);
  const content = (made.doc.content ?? []).map((node): TiptapNode => {
    if (before.has(node) || !isSectionNode(node)) return node;
    // Not the id of something made from a document's own list (is-resolution-section.ts): from now on it belongs to the template.
    const wish = node.attrs.id.replace(/^res(\d*)-/, "resolution$1_");
    let id = wish;
    for (let at = 2; taken.has(id); at += 1) id = wish + "_" + at;
    taken.add(id);
    const item = list.items.find((one) => new RegExp("^res\\d*-" + one.id + "(-\\d+)?$").test(node.attrs.id));
    const clause = item?.kind === "PARTIAL" ? clauses.get(item.partialId) : undefined;
    const from = item?.kind === "PARTIAL" && !item.copy ? (linked.get(item.partialId) ?? null) : null;
    const blocks = (node.content ?? []).flatMap((block) => written(block, from));
    // One that is gone says so where it stands, as every link that leads nowhere does.
    const gone = item?.kind === "PARTIAL" && !clause?.doc ? [clauseLine(clause?.reference ?? "missing-section")] : [];
    const title = item && item.heading === "" ? (clause?.name ?? node.attrs.title) : node.attrs.title || "Empty line";
    return { ...node, attrs: { ...node.attrs, id, title: trimTitle(title), ...(off.has(node.attrs.id) ? { use: "off", rule: null } : {}) }, content: [...blocks, ...gone] };
  });
  return { doc: stampLetter({ ...made.doc, content }, letterRule(doc)), placeholders: made.placeholders };
}
