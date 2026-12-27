import { isSameName } from "@/lib/contacts/is-same-name";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { personCopyId } from "./person-copy-id";
import { personRecordKey } from "./person-record-key";
import { repeatedSections } from "./repeated-sections";

const RECORD = /^(officer|shareholder):/;

// The document (mine) with the keys its listed people have now (fresh). Somebody who was linked to a contact since, or no longer is, is listed under another key, but is the same entry: what was written in their copies and typed about them stays
// theirs. Paired are only people one of the two does not know by key: by the post or holding they were read from, else, where the one is a contact and the other a record that names no number, by a name that stands once on each side.
export function followPersonKeys(mine: LiveDocument, fresh: LiveDocument): LiveDocument {
  return Object.entries(fresh.state.people).reduce((live, [list, now]) => {
    const { people, removedPeople, peopleOrder } = live.state;
    const known = [...(people[list] ?? []), ...(removedPeople[list] ?? [])];
    const gone = known.filter((one) => !one.other && !now.some(({ key }) => key === one.key));
    const come = now.filter((one) => !known.some(({ key }) => key === one.key));
    const recordOf = ({ key, idKey }: LivePerson) => (idKey && RECORD.test(idKey) ? idKey : RECORD.test(key) ? personRecordKey(key) : null);
    const nameOf = (one: LivePerson) => one.fields.name?.value ?? "";
    const isNamed = (a: LivePerson, b: LivePerson) => a.key.startsWith("contact:") !== b.key.startsWith("contact:") && !(a.idKey && b.idKey) && isSameName(nameOf(a), nameOf(b));
    const keys = new Map<string, string>();
    for (const one of come) {
      const free = gone.filter(({ key }) => !keys.has(key));
      const byRecord = free.find((was) => recordOf(was) !== null && recordOf(was) === recordOf(one));
      const named = free.filter((was) => isNamed(was, one));
      const was = byRecord ?? (named.length === 1 && come.filter((other) => isNamed(named[0]!, other)).length === 1 ? named[0] : undefined);
      if (was) keys.set(was.key, one.key);
    }
    if (keys.size === 0) return live;
    const ids = new Map(repeatedSections(live.state, list).flatMap(({ attrs }) => [...keys].map(([was, key]) => [personCopyId(attrs.id, was), personCopyId(attrs.id, key)] as const)));
    // Every place that names one of their copies, or one of them in this list.
    const follow = <T,>(value: T): T => {
      if (typeof value === "string") return (ids.get(value) ?? value) as T;
      if (Array.isArray(value)) return value.map(follow) as T;
      if (value === null || typeof value !== "object") return value;
      const next = Object.fromEntries(Object.entries(value).map(([name, held]) => [ids.get(name) ?? name, follow(held)]));
      return ("list" in next && next.list === list && typeof next.key === "string" ? { ...next, key: keys.get(next.key) ?? next.key } : next) as T;
    };
    const renamed = <P extends LivePerson>(all: Record<string, P[]>) => (all[list] ? { ...all, [list]: all[list].map((one) => ({ ...one, key: keys.get(one.key) ?? one.key })) } : all);
    const { doc, state } = follow({ doc: live.doc, state: live.state });
    const order = peopleOrder?.[list];
    return { doc, state: { ...state, people: renamed(state.people), removedPeople: renamed(state.removedPeople), ...(order ? { peopleOrder: { ...peopleOrder, [list]: order.map((key) => keys.get(key) ?? key) } } : {}) } };
  }, mine);
}
