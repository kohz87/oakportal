import type { PartialMap } from "@/lib/templates/render-types";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { copyClause } from "./copy-clause";
import { putResolutionText } from "./put-resolution-text";
import type { ResolutionClause } from "./resolution-clause";
import type { ResolutionItem, ResolutionList } from "./resolution-list-schema";
import { resolutionSections } from "./resolution-sections";
import { SUBJECT_LINE_KEY } from "./subject-line-key";

// doc: the template with its resolutions as sections of its own. partials: the text of their clauses, by the names those sections call it by. placeholders: what the clauses say
// about their questions. off: the sections of the resolutions that are switched off.
export type ComposedResolutions = { doc: TiptapNode; partials: PartialMap; placeholders: unknown[]; off: string[] };

// A template with the resolutions of one document written into the place it has for them, so that a resolution is text, questions, lists and conditions like any other part of
// the template: everything that reads, fills and prints a template does the rest. Without any the place stays as it is, one resolution to fill in.
export function composeResolutions(doc: TiptapNode, list: ResolutionList, clauses: ReadonlyMap<string, ResolutionClause>): ComposedResolutions {
  const partials = new Map<string, TiptapNode>();
  const placeholders: unknown[] = [];
  const off: string[] = [];
  const copies = new Map<string, ResolutionClause | null>();
  const clauseOf = (item: ResolutionItem): ResolutionClause | null => {
    if (item.kind !== "PARTIAL") return null;
    const name = item.partialId + "-" + (item.copy ?? 1);
    if (!copies.has(name)) {
      const clause = clauses.get(item.partialId) ?? null;
      const mine = clause && item.copy ? copyClause(clause, item.copy) : clause;
      copies.set(name, mine);
      placeholders.push(...(mine?.placeholders ?? []));
    }
    return copies.get(name)!;
  };
  let slots = 0;
  const all = doc.content ?? [];
  const content = all.flatMap((node, at): TiptapNode[] => {
    if (!isSectionNode(node)) return [node];
    if (node.attrs.rule?.field === SUBJECT_LINE_KEY) {
      if (list.subject === "") return [];
      // Its name is what it says, and its id is no resolution's, so that another subject is seen as such (follow-resolutions.ts).
      return [{ ...putResolutionText(node, SUBJECT_LINE_KEY, list.subject), attrs: { ...node.attrs, id: "res0-subject", title: list.subject.slice(0, 200), use: "required", rule: null } }];
    }
    if (node.attrs.repeat !== "resolutions" || list.items.length === 0) return [node];
    slots += 1;
    const prefix = "res" + (slots === 1 ? "" : slots) + "-";
    const made = list.items.flatMap((item) => {
      const clause = clauseOf(item);
      const sections = resolutionSections(node, item, clause?.doc ?? null, prefix, (blocks, part) => {
        const name = ("resolution-" + clause!.id + "-" + ((item.kind === "PARTIAL" && item.copy) || 1) + "-" + part).toLowerCase().replace(/[^a-z0-9_-]/g, "-");
        partials.set(name, { ...clause!.doc, type: "doc", content: [...blocks] });
        return { type: "paragraph", content: [{ type: "text", text: "{{> " + name + "}}" }] };
      });
      if (item.on === false) off.push(...sections.map(({ attrs }) => attrs.id));
      return sections;
    });
    // The list a clause ends in is not the list of the section after it: something stands between, or both would be written out person by person.
    const [last, next] = [made.at(-1), all[at + 1]];
    if (last?.attrs.repeat && next && isSectionNode(next) && next.attrs.repeat === last.attrs.repeat) made.push({ type: OAK_SECTION, attrs: newSectionAttrs(prefix + "end", "", "required"), content: [{ type: "paragraph" }] });
    return made;
  });
  return { doc: { ...doc, content }, partials, placeholders, off };
}
