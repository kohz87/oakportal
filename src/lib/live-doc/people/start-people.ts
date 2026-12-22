import type { LivePerson, LiveState } from "@/lib/live-doc/live-state-schema";
import { listCopies } from "@/lib/templates/repeats/list-copies";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LiveDocument } from "./live-document";
import { liveListName } from "./live-list-name";
import { livePersonRow } from "./live-person-row";
import { makePersonCopy } from "./make-person-copy";
import { personCopyId } from "./person-copy-id";

// Writes out the repeated sections of a document that is being made: one copy for each person, where the template has the section and in the order
// it prints (listCopies). Each pattern is kept in the state for people added later. people holds everyone chosen, by liveListName. doc is the whole
// template and state its sections as they were decided, those that are off set aside there already; they are left out of the text here.
export function startPeople(doc: TiptapNode, state: LiveState, people: Record<string, LivePerson[]>): LiveDocument {
  const patterns = new Map(listPieces(doc).flatMap(({ section }) => (section?.attrs.repeat ? [[section.attrs.id, section] as const] : [])));
  const lists = Object.fromEntries([...patterns.values()].map((pattern) => [liveListName(pattern.attrs)!, people[liveListName(pattern.attrs)!] ?? []]));
  const on = state.sectionOrder.map((id) => ({ id, on: state.sections[id]!.on }));
  const content: TiptapNode[] = [];
  const order: string[] = [];
  const sections: LiveState["sections"] = { ...state.sections };
  for (const [id, pattern] of patterns) if (sections[id]) sections[id] = { ...sections[id], pattern };

  const parts = listCopies(doc, on, (section) => lists[liveListName(section)!]!.map((person) => livePersonRow(person, section.repeat!)));
  for (const { section, row, blocks } of parts) {
    const pattern = section && patterns.get(section.id);
    if (!section) content.push(...blocks);
    else if (!pattern) content.push({ type: OAK_SECTION, attrs: section, content: [...blocks] });
    else {
      const copy = makePersonCopy(pattern, lists[liveListName(section)!]!.find((person) => person.key === row!.key)!);
      if (!copy) continue;
      content.push(copy);
      sections[copy.attrs.id] = { on: true, by: section.use === "required" ? "required" : "default", parked: null, pattern: null };
    }
  }
  // The patterns of sections that stand together come first, then everyone's copies in the order they print.
  const printed = content.flatMap((node) => (node.type === OAK_SECTION ? [String(node.attrs!.id)] : []));
  const copiesOf = (id: string) => (patterns.has(id) ? new Set(lists[liveListName(patterns.get(id)!.attrs)!]!.map((person) => personCopyId(id, person.key))) : new Set<string>());
  let waiting = new Set<string>();
  const flush = () => {
    order.push(...printed.filter((id) => waiting.has(id)));
    waiting = new Set();
  };
  let run: string | null = null;
  for (const { section } of listPieces(doc)) {
    const list = section && liveListName(section.attrs);
    if (list === null || list !== run) flush();
    run = list;
    if (!section) continue;
    order.push(section.attrs.id);
    for (const id of copiesOf(section.attrs.id)) waiting.add(id);
  }
  flush();
  return { doc: { ...doc, content }, state: { ...state, people: { ...state.people, ...lists }, sections, sectionOrder: order } };
}
