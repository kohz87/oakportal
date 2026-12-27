import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import { copyOwner } from "./copy-owner";

// The document with the same people of a list in another order. Wherever copies of the list stand together they change places among themselves, person by person, each with its words; every other section and
// text outside sections stays where it is.
export function placePeople({ doc, state }: LiveDocument, list: string, people: LivePerson[]): LiveDocument {
  const rank = new Map(people.map((one, i) => [one.key, i]));
  const rankOf = (id: string) => {
    const owner = copyOwner(state, id);
    return owner?.list === list ? (rank.get(owner.person.key) ?? null) : null;
  };
  const runs: { theirs: boolean; ids: string[] }[] = [];
  for (const id of state.sectionOrder) {
    const theirs = rankOf(id) !== null;
    if (runs.at(-1)?.theirs === theirs) runs.at(-1)!.ids.push(id);
    else runs.push({ theirs, ids: [id] });
  }
  const sectionOrder = runs.flatMap(({ theirs, ids }) => (theirs ? [...ids].sort((a, b) => rankOf(a)! - rankOf(b)!) : ids));
  const place = new Map(sectionOrder.map((id, i) => [id, i]));
  const content = doc.content ?? [];
  const isTheirs = (node: (typeof content)[number]) => node.type === OAK_SECTION && rankOf(String(node.attrs?.id)) !== null;
  const queue = content.filter(isTheirs).sort((a, b) => place.get(String(a.attrs!.id))! - place.get(String(b.attrs!.id))!);
  return { doc: { ...doc, content: content.map((node) => (isTheirs(node) ? queue.shift()! : node)) }, state: { ...state, sectionOrder, people: { ...state.people, [list]: people } } };
}
