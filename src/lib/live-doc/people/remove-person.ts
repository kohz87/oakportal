import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import { personCopyId } from "./person-copy-id";
import { repeatedSections } from "./repeated-sections";

// Takes a person out of a list: their copies leave the document and are kept with their edits, so addPerson brings them back as they were.
// Nobody else's text changes; a value of theirs somebody pasted elsewhere stays, with its value. Nothing changes for a person who is not there.
export function removePerson({ doc, state }: LiveDocument, list: string, key: string): LiveDocument {
  const here = state.people[list] ?? [];
  const person = here.find((one) => one.key === key);
  if (!person) return { doc, state };
  const ids = new Set(repeatedSections(state, list).map((pattern) => personCopyId(pattern.attrs.id, key)));
  const isTheirs = (node: { type: string; attrs?: Record<string, unknown> }) => node.type === "oakSection" && ids.has(String(node.attrs?.id));
  const inText = (doc.content ?? []).filter(isTheirs).map((node) => [node.attrs!.id as string, node as SectionNode]);
  const off = Object.entries(state.sections).flatMap(([id, section]) => (ids.has(id) && section.parked ? [[id, section.parked]] : []));
  return {
    doc: { ...doc, content: (doc.content ?? []).filter((node) => !isTheirs(node)) },
    state: {
      ...state,
      sections: Object.fromEntries(Object.entries(state.sections).filter(([id]) => !ids.has(id))),
      sectionOrder: state.sectionOrder.filter((id) => !ids.has(id)),
      people: { ...state.people, [list]: here.filter((one) => one !== person) },
      removedPeople: { ...state.removedPeople, [list]: [...(state.removedPeople[list] ?? []), { ...person, parked: Object.fromEntries([...inText, ...off]) }] },
    },
  };
}
