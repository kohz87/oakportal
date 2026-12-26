import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { LiveDocument } from "../live-document";
import type { RemovedPerson } from "../live-state-schema";
import { listFieldAttrs } from "../list-field-attrs";
import { liveSectionNodes } from "../live-section-nodes";
import { copyOwner } from "../people/copy-owner";
import { liveListName } from "../people/live-list-name";
import { personCopyId } from "../people/person-copy-id";
import { repeatedSections } from "../people/repeated-sections";
import { arrangeLive } from "./arrange-live";

// The document without these sections, each person's copy of them too. Its answers stay: another place may print them, and what no text needs is not asked. A list of people goes with the last section
// that was repeated for it, unless isKept: by default when a value of one of them stands elsewhere in the text.
export function removeLiveSections(live: LiveDocument, ids: readonly string[], isKept?: (list: string) => boolean): LiveDocument {
  const { doc, state } = live;
  const gone = new Set(state.sectionOrder.filter((id) => ids.includes(copyOwner(state, id)?.pattern.attrs.id ?? id)));
  if (gone.size === 0) return live;
  const without = <T>(all: Readonly<Record<string, T>>, out: ReadonlySet<string>) => Object.fromEntries(Object.entries(all).filter(([id]) => !out.has(id)));
  const away = (one: RemovedPerson): RemovedPerson => ({ ...one, parked: without(one.parked, new Set(ids.map((id) => personCopyId(id, one.key)))) });
  const sectionOrder = state.sectionOrder.filter((id) => !gone.has(id));
  const next: LiveDocument = {
    doc: { ...doc, content: (doc.content ?? []).filter((node) => !isSectionNode(node) || !gone.has(node.attrs.id)) },
    state: { ...state, sections: without(state.sections, gone), sectionOrder, removedPeople: Object.fromEntries(Object.entries(state.removedPeople).map(([list, people]) => [list, people.map(away)])) },
  };
  const standsElsewhere = (list: string) => listFieldAttrs(liveSectionNodes(next)).some(({ person }) => person?.list === list);
  const lists = new Set([...gone].flatMap((id) => (state.sections[id]!.pattern && liveListName(state.sections[id]!.pattern!.attrs)) || []));
  const unused = new Set([...lists].filter((list) => repeatedSections(next.state, list).length === 0 && !(isKept ?? standsElsewhere)(list)));
  return arrangeLive({ ...next, state: { ...next.state, people: without(next.state.people, unused), removedPeople: without(next.state.removedPeople, unused) } }, sectionOrder);
}
