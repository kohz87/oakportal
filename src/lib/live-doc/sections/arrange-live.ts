import { arrangeIds } from "@/lib/templates/sections/arrange-ids";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import { listSections } from "@/lib/templates/sections/list-sections";
import { headIds } from "@/lib/templates/sections/parts/head-ids";
import { keepPartsTogether } from "@/lib/templates/sections/parts/keep-parts-together";
import type { LiveDocument } from "../live-document";
import { liveListName } from "../people/live-list-name";
import { personCopyId } from "../people/person-copy-id";
import { textSectionAttrs } from "../text-section-attrs";
import { textSectionIds } from "../text-section-ids";
import { baseSectionAttrs } from "./base-section-attrs";
import { baseSectionIds } from "./base-section-ids";

// The document with its sections in another order; every word goes with its section, and a part of a numbered section with its heading. Repeated sections of one list that stand together are written out person by person, as they are when a
// document is made (people/start-people.ts), so the page and the server come to the same order.
export function arrangeLive({ doc, state }: LiveDocument, wanted: readonly string[]): LiveDocument {
  const runs: { list: string | null; ids: string[] }[] = [];
  for (const id of keepPartsTogether(arrangeIds(baseSectionIds(state), wanted), headIds(baseSectionAttrs(state, textSectionAttrs(doc))))) {
    const pattern = state.sections[id]!.pattern;
    const list = pattern && liveListName(pattern.attrs);
    const last = runs.at(-1);
    if (last && list !== null && last.list === list) last.ids.push(id);
    else runs.push({ list, ids: [id] });
  }
  const copies = ({ list, ids }: (typeof runs)[number]) => (list === null ? [] : (state.people[list] ?? []).flatMap(({ key }) => ids.map((id) => personCopyId(id, key)))).filter((id) => Object.hasOwn(state.sections, id));
  const next = { ...state, sectionOrder: runs.flatMap((run) => [...run.ids, ...copies(run)]) };
  const nodes = new Map(listSections(doc).map((node) => [node.attrs.id, node]));
  if (state.sectionOrder.length === 0) return { doc, state: next };
  const ordered = textSectionIds(next).flatMap((id) => nodes.get(id) ?? []);
  // Text of an older document that is in no section keeps its place among them.
  const content = (doc.content ?? []).flatMap((node) => (node.type === OAK_SECTION ? (ordered.shift() ?? []) : [node]));
  return { doc: { ...doc, content: [...content, ...ordered] }, state: next };
}
