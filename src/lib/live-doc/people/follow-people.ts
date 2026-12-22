import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { addPerson } from "./add-person";
import { removePerson } from "./remove-person";
import { repeatedSections } from "./repeated-sections";

// The stored document with its people added and removed as they are in the edited one, so that everything else about the two can be compared.
// fresh holds the people the document did not know, as the server reads them; one who is not there is not added, and the comparison fails.
export function followPeople(before: LiveDocument, after: LiveDocument, fresh: Readonly<Record<string, readonly LivePerson[]>>): LiveDocument {
  let live = before;
  for (const list of new Set([...Object.keys(before.state.people), ...Object.keys(after.state.people)])) {
    // A list an {{#each}} wrote out has no copies: its people never change, and the comparison sees it when they did.
    if (repeatedSections(before.state, list).length === 0) continue;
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
    // People are only ever added at the end, so whoever is still in their old order was never taken out.
    const now = (live.state.people[list] ?? []).map((one) => one.key);
    let kept = 0;
    const leaving = now.filter((key) => (key === wanted[kept] ? ((kept += 1), false) : true));
    for (const key of leaving) live = removePerson(live, list, key);
    for (const key of wanted.slice(kept)) add(key);
  }
  return live;
}
