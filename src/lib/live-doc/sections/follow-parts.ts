import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { LiveDocument } from "../live-document";
import { liveSectionNodes } from "../live-section-nodes";
import { copyOwner } from "../people/copy-owner";
import { personCopyId } from "../people/person-copy-id";

// The document somebody wrote in (mine) with its numbered headings joined to what stands under them as the document has it now (fresh, join-numbered-parts.ts), or apart again where it switches them apart (keep-old-switches.ts): only those settings change, no word, so a
// draft from before the two were one section keeps all that was written in it. The same document when nothing differs.
export function followParts(mine: LiveDocument, fresh: LiveDocument): LiveDocument {
  const { state } = mine;
  const known = new Map(liveSectionNodes(mine).map(({ attrs }) => [attrs.id, attrs]));
  const older = liveSectionNodes(fresh).flatMap(({ attrs }) => (known.has(attrs.id) && known.get(attrs.id)!.partOf !== attrs.partOf && (!attrs.partOf || known.has(attrs.partOf)) && copyOwner(fresh.state, attrs.id) === null ? [attrs] : []));
  if (older.length === 0) return mine;
  const people = [...Object.values(state.people), ...Object.values(state.removedPeople)].flat().map(({ key }) => key);
  const by = new Map<string, SectionAttrs>(older.flatMap((attrs) => [attrs.id, ...people.map((key) => personCopyId(attrs.id, key))].map((id) => [id, attrs] as const)));
  const put = (node: SectionNode): SectionNode => {
    const now = by.get(node.attrs.id);
    if (!now) return node;
    const { partOf: _was, ...attrs } = node.attrs;
    void _was;
    return { ...node, attrs: { ...attrs, ...(node.attrs.id === now.id ? { rule: now.rule } : {}), ...(now.partOf ? { partOf: now.partOf } : {}) } };
  };
  const all = <T,>(some: Readonly<Record<string, T>>, change: (one: T) => T) => Object.fromEntries(Object.entries(some).map(([id, one]) => [id, change(one)]));
  return {
    doc: { ...mine.doc, content: (mine.doc.content ?? []).map((node): TiptapNode => (isSectionNode(node) ? put(node) : node)) },
    state: {
      ...state,
      sections: all(state.sections, (one) => ({ ...one, parked: one.parked && put(one.parked), pattern: one.pattern && put(one.pattern) }) as typeof one),
      removedPeople: all(state.removedPeople, (list) => list.map((one) => ({ ...one, parked: all(one.parked, put) }))),
    },
  };
}
