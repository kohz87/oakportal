import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { isNewPerson } from "@/lib/templates/party/is-new-person";
import { listRepeat } from "./list-repeat";

// Whether a new value for this field may be another person's name: only for the name of somebody in a list of people, and not when just capitals or
// spaces differ. Somebody who was typed here has no record to part from. A name that was blanked first asks too, or typing it in two steps would keep the ID number of the person before.
export function asksSamePerson({ key, person }: FieldAttrs, before: string, after: string): boolean {
  const plain = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();
  return key === "name" && person !== null && !isNewPerson(person.key) && listRepeat(person.list) !== "resolutions" && plain(after) !== "" && plain(after) !== plain(before);
}
