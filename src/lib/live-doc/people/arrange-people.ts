import type { LiveDocument } from "@/lib/live-doc/live-document";
import { personRecordKey } from "./person-record-key";
import { placePeople } from "./place-people";
import { repeatedSections } from "./repeated-sections";

// The document with the people of one list in this order (keys of peopleOrder, also of those who are switched off, who keep the place for when they come back). Whatever the list prints follows: each
// person's copies go with their words, and with them the signature blocks e-signing reads. Somebody not named stays behind the others; two shareholdings of one person stay together. No other list
// changes, and one no section prints stays as it is.
export function arrangePeople(live: LiveDocument, list: string, order: readonly string[]): LiveDocument {
  if (repeatedSections(live.state, list).length === 0) return live;
  const here = live.state.people[list] ?? [];
  const placeOf = ({ key }: { key: string }) => (order.includes(personRecordKey(key)) ? order.indexOf(personRecordKey(key)) : order.length);
  const people = [...here].sort((a, b) => placeOf(a) - placeOf(b));
  const { doc, state } = people.every((one, i) => one === here[i]) ? live : placePeople(live, list, people);
  return { doc, state: { ...state, peopleOrder: { ...state.peopleOrder, [list]: [...order] } } };
}
