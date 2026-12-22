import { findBlanks } from "./find-blanks";
import { listRepeat } from "./people/list-repeat";
import { personFieldKey } from "./people/person-field-key";
import type { LiveDocument } from "./live-document";

// The names of the fields still blank in the text, each once, for the notes on the generation record: "officers.address" for a listed person's, "director.address" for one a
// section repeats for, as the template names it.
export function blankKeys(live: LiveDocument): string[] {
  return [...new Set(findBlanks(live).map(({ key, person }) => (person ? (listRepeat(person.list) ? personFieldKey(person.list, key) : person.list + "." + key) : key)))];
}
