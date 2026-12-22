import type { LivePerson, LiveState } from "@/lib/live-doc/live-state-schema";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { listCopies } from "@/lib/templates/repeats/list-copies";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { liveListName } from "./live-list-name";
import { livePersonRow } from "./live-person-row";
import { makePersonCopy } from "./make-person-copy";
import { personCopyId } from "./person-copy-id";
import { withPatternFields } from "./with-pattern-fields";

// Writes out the repeated sections of a document that is being made: one copy for each person, where the template has the section and in the order
// it prints (listCopies). Each pattern is kept in the state for people added later, and its copies are on or off with it. people holds everyone
// chosen, by liveListName. doc is the whole template with its fields live, and state its sections as they were decided; the text given back
// holds only what is on.
export function startPeople(doc: TiptapNode, state: LiveState, people: Readonly<Record<string, readonly LivePerson[]>>): LiveDocument {
  const patterns = new Map(listPieces(doc).flatMap(({ section }) => (section?.attrs.repeat ? [[section.attrs.id, section] as const] : [])));
  const lists: Record<string, LivePerson[]> = {};
  const patternsOf = (list: string): SectionNode[] => [...patterns.values()].filter((pattern) => liveListName(pattern.attrs) === list);
  for (const list of new Set([...patterns.values()].map((pattern) => liveListName(pattern.attrs)!))) {
    lists[list] = (people[list] ?? []).map((person) => withPatternFields(person, patternsOf(list)));
  }
  const content: TiptapNode[] = [];
  const copies: string[] = [];
  const sections: LiveState["sections"] = { ...state.sections };
  for (const [id, pattern] of patterns) sections[id] = { ...sections[id]!, pattern };

  const all = state.sectionOrder.map((id) => ({ id, on: true }));
  const parts = listCopies(doc, all, (section) => lists[liveListName(section)!]!.map((person) => livePersonRow(person, liveListName(section)!)));
  for (const { section, row, blocks } of parts) {
    if (!section) {
      content.push(...blocks);
      continue;
    }
    const pattern = patterns.get(section.id);
    const own = sections[section.id]!;
    if (!pattern) {
      if (own.on) content.push({ type: OAK_SECTION, attrs: section, content: [...blocks] });
      continue;
    }
    const copy = makePersonCopy(pattern, lists[liveListName(section)!]!.find((person) => person.key === row!.key)!);
    if (!copy) continue;
    copies.push(copy.attrs.id);
    if (own.on) content.push(copy);
    sections[copy.attrs.id] = own.on ? { on: true, by: own.by, parked: null, pattern: null } : { on: false, by: own.by, parked: copy, pattern: null };
  }
  // The patterns of sections that stand together come first, then everyone's copies in the order they print.
  const order: string[] = [];
  let waiting = new Set<string>();
  const flush = () => {
    order.push(...copies.filter((id) => waiting.has(id)));
    waiting = new Set();
  };
  let run: string | null = null;
  for (const { section } of listPieces(doc)) {
    const list = section && liveListName(section.attrs);
    if (list === null || list !== run) flush();
    run = list;
    if (!section) continue;
    order.push(section.attrs.id);
    if (list !== null) for (const person of lists[list]!) waiting.add(personCopyId(section.attrs.id, person.key));
  }
  flush();
  return { doc: { ...doc, content }, state: { ...state, people: { ...state.people, ...lists }, sections, sectionOrder: order } };
}
