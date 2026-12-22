import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import type { LiveDocument } from "./live-document";
import { makePersonCopy } from "./make-person-copy";
import { personCopyId } from "./person-copy-id";
import { putCopy } from "./put-copy";
import { repeatedSections } from "./repeated-sections";

// Adds a person at the end of a list: each repeated section of the list that is used gets a copy for them. Somebody who was taken out before
// comes back as they were, with their values and the text of their copies as it was left. Nothing changes for a person already there, or a list no section prints. Sections of
// the list that stand together stay person by person: the new copies follow the last person's.
export function addPerson(live: LiveDocument, list: string, person: LivePerson): LiveDocument {
  const here = live.state.people[list] ?? [];
  const patterns = repeatedSections(live.state, list);
  if (patterns.length === 0 || here.some((one) => one.key === person.key)) return live;
  const removed = live.state.removedPeople[list] ?? [];
  const back = removed.find((one) => one.key === person.key);
  const { parked, ...known } = back ?? { ...person, parked: null };
  let next: LiveDocument = {
    ...live,
    state: {
      ...live.state,
      people: { ...live.state.people, [list]: [...here, known] },
      removedPeople: back ? { ...live.state.removedPeople, [list]: removed.filter((one) => one !== back) } : live.state.removedPeople,
    },
  };
  const idsOf = (key: string) => patterns.map((pattern) => personCopyId(pattern.attrs.id, key));
  const own = idsOf(person.key);
  const ownerOf = new Map(here.flatMap((one) => idsOf(one.key).map((id) => [id, one.key] as const)));
  for (const pattern of patterns) {
    const id = personCopyId(pattern.attrs.id, person.key);
    // A copy that was off when they were taken out still is.
    if (next.state.sections[id] || !next.state.sections[pattern.attrs.id]?.on) continue;
    const copy = parked ? parked[id] : makePersonCopy(pattern, known);
    if (!copy) continue;
    const order = next.state.sectionOrder;
    const others = here.map((one) => order.indexOf(personCopyId(pattern.attrs.id, one.key)));
    // After the last person who has this section, and after everything of theirs and of the new person that follows on.
    let at = Math.max(order.indexOf(pattern.attrs.id), ...others);
    const last = ownerOf.get(order[at]!);
    if (last === undefined) while (patterns.some((one) => one.attrs.id === order[at + 1])) at += 1;
    else while (ownerOf.get(order[at + 1]!) === last) at += 1;
    while (own.includes(order[at + 1]!)) at += 1;
    next = putCopy(next, copy, order[at]!);
  }
  return next;
}
