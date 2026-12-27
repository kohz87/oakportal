import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveListName } from "./live-list-name";

// A document before it is made with where everybody of its lists stands, as its answers keep it (order: by the list's tag): so whoever is switched off has their place when it is opened again.
export function withPeopleOrder(live: LiveDocument, order: Readonly<Record<string, string[]>>): LiveDocument {
  const names = new Set(Object.values(live.state.sections).flatMap(({ pattern }) => (pattern ? (liveListName(pattern.attrs) ?? []) : [])));
  const lists = Object.entries(order).map(([tag, keys]) => [tag.replaceAll("-", "_").replaceAll("+", "__"), keys] as const).filter(([list]) => names.has(list));
  return lists.length === 0 ? live : { ...live, state: { ...live.state, peopleOrder: Object.fromEntries(lists) } };
}
