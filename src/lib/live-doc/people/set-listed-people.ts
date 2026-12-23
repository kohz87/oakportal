import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import type { FieldChange } from "@/lib/live-doc/set-field";
import { addPerson } from "./add-person";
import { removePerson } from "./remove-person";
import { updatePerson } from "./update-person";

// The document with exactly these people in a list, in this order, with their details as they are now. Whoever stays keeps what was written in
// their copies, also when they move to another place, and what somebody typed about them.
export function setListedPeople(live: LiveDocument, list: string, now: readonly LivePerson[], by: Pick<FieldChange, "at" | "byId">): LiveDocument {
  const here = live.state.people[list] ?? [];
  let same = 0;
  while (same < here.length && here[same]!.key === now[same]?.key) same += 1;
  let next = here.slice(same).reduce((doc, person) => removePerson(doc, list, person.key), live);
  next = now.slice(same).reduce((doc, person) => addPerson(doc, list, person), next);
  const state = now.reduce((so, person) => {
    const known = so.people[list]?.find((one) => one.key === person.key);
    return known && !known.other ? updatePerson(so, list, known, person, by) : so;
  }, next.state);
  return { doc: next.doc, state };
}
