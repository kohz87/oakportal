import { listSections } from "@/lib/templates/sections/list-sections";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { SIGNED_TEXT_ID } from "@/lib/templates/sections/signed-text-id";
import type { LiveDocument } from "../live-document";
import type { LivePerson, LiveSection } from "../live-state-schema";
import { liveListName } from "../people/live-list-name";
import { makePersonCopy } from "../people/make-person-copy";
import { withPatternFields } from "../people/with-pattern-fields";
import { arrangeLive } from "./arrange-live";
import { baseSectionIds } from "./base-section-ids";
import { wrapWholeText } from "./wrap-whole-text";

// The document with the sections of another one (piece, made by the server from the library or from somebody's own words) in the order given. What the document already says stays: an answer both have
// is the document's, and a repeated section is written out for the people the document lists, who get the details it prints of them; also for whoever was taken out, should they come back.
// What the piece says in somebody's copy is theirs here too.
export function addLiveSections(live: LiveDocument, piece: LiveDocument, order: readonly string[]): LiveDocument {
  const { doc, state } = wrapWholeText(live, order.includes(SIGNED_TEXT_ID));
  const known = new Set(state.sectionOrder);
  const ids = baseSectionIds(piece.state).filter((id) => !known.has(id));
  if (ids.length === 0) return live;
  const nodes = new Map(listSections(piece.doc).map((node) => [node.attrs.id, node]));
  const content = [...(doc.content ?? [])];
  const sections: Record<string, LiveSection> = { ...state.sections };
  const sectionOrder = [...state.sectionOrder];
  const people = { ...state.people };
  const removedPeople = { ...state.removedPeople };
  const put = (node: SectionNode, by: LiveSection["by"]) => {
    content.push(node);
    sections[node.attrs.id] = { on: true, by, parked: null, pattern: null };
    sectionOrder.push(node.attrs.id);
  };
  for (const id of ids) {
    const { by, pattern } = piece.state.sections[id]!;
    if (!pattern) {
      const node = nodes.get(id);
      if (node) put(node, by);
      continue;
    }
    const list = liveListName(pattern.attrs)!;
    const offered = piece.state.people[list] ?? [];
    // Somebody typed in the place of a listed person is not that person of the records.
    const full = <T extends LivePerson>(one: T): T => {
      const read = one.other ? undefined : offered.find(({ key }) => key === one.key);
      const fields = { ...read?.fields, ...one.fields };
      return withPatternFields(Object.keys(fields).length === Object.keys(one.fields).length ? one : { ...one, fields }, [pattern]) as T;
    };
    const gone = piece.state.removedPeople[list] ?? [];
    const written = new Map([...nodes, ...gone.flatMap(({ parked }) => Object.entries(parked))]);
    const copyFor = (person: LivePerson) => {
      const copy = makePersonCopy(pattern, person);
      return copy && { ...copy, content: written.get(copy.attrs.id)?.content ?? copy.content };
    };
    people[list] = (people[list] ?? offered).map(full);
    const listed = new Set([...people[list], ...(removedPeople[list] ?? [])].map(({ key }) => key));
    removedPeople[list] = [...(removedPeople[list] ?? []), ...gone.filter(({ key }) => !listed.has(key))].map((one) => {
      const now = full(one);
      const copy = copyFor(now);
      return copy ? { ...now, parked: { ...now.parked, [copy.attrs.id]: copy } } : now;
    });
    if (removedPeople[list].length === 0) delete removedPeople[list];
    sections[id] = { on: true, by, parked: null, pattern };
    sectionOrder.push(id);
    for (const person of people[list]) {
      const copy = copyFor(person);
      if (copy) put(copy, by);
    }
  }
  const asked = piece.state.fieldOrder.filter((key) => !Object.hasOwn(state.fields, key));
  return arrangeLive(
    {
      doc: { ...doc, content },
      state: { ...state, ...(piece.state.itemFields ? { itemFields: { ...piece.state.itemFields, ...state.itemFields } } : {}), sections, sectionOrder, people, removedPeople, fields: { ...state.fields, ...Object.fromEntries(asked.map((key) => [key, piece.state.fields[key]!])) }, fieldOrder: [...state.fieldOrder, ...asked] },
    },
    order,
  );
}
