import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { addPerson } from "./add-person";
import { forgetPerson } from "./forget-person";
import { placePeople } from "./place-people";
import { removePerson } from "./remove-person";
import { repeatedSections } from "./repeated-sections";
import { wasReadAnew } from "./was-read-anew";

// The stored document with its people added, removed and moved as they are in the edited one, so that everything else about the two can be compared.
// fresh holds the people the document did not know, as the server reads them; one who is not there is not added, and the comparison fails.
export function followPeople(before: LiveDocument, after: LiveDocument, fresh: Readonly<Record<string, readonly LivePerson[]>>): LiveDocument {
  let live = before;
  for (const list of new Set([...Object.keys(before.state.people), ...Object.keys(after.state.people)])) {
    // A list an {{#each}} wrote out has no copies: its people never change, and the comparison sees it when they did.
    if (repeatedSections(before.state, list).length === 0) continue;
    // Whoever was added again from the contacts after leaving the company is another entry, though their key is the same.
    for (const old of [...(before.state.people[list] ?? []), ...(before.state.removedPeople[list] ?? [])]) {
      const again = after.state.people[list]?.find((one) => one.key === old.key);
      if (again && wasReadAnew(old, again) && fresh[list]?.some((one) => one.key === old.key)) live = forgetPerson(live, list, old.key);
    }
    const wanted = (after.state.people[list] ?? []).map((one) => one.key);
    const add = (key: string) => {
      const person = live.state.removedPeople[list]?.find((one) => one.key === key) ?? fresh[list]?.find((one) => one.key === key);
      if (person) live = addPerson(live, list, person);
    };
    const known = new Set([...(before.state.people[list] ?? []), ...(before.state.removedPeople[list] ?? [])].map((one) => one.key));
    // Somebody who was added and taken out again before the document was saved.
    for (const { key } of after.state.removedPeople[list] ?? []) {
      if (known.has(key)) continue;
      add(key);
      live = removePerson(live, list, key);
    }
    const now = (live.state.people[list] ?? []).map((one) => one.key);
    for (const key of now) if (!wanted.includes(key)) live = removePerson(live, list, key);
    for (const key of wanted) if (!now.includes(key)) add(key);
    // Whoever edits it sets the order.
    const people = live.state.people[list] ?? [];
    const placed = wanted.flatMap((key) => people.find((one) => one.key === key) ?? []);
    if (placed.length === people.length && placed.some((one, i) => one !== people[i])) live = placePeople(live, list, placed);
  }
  return live;
}
