import { findBlanks } from "./find-blanks";
import type { LiveDocument } from "./live-document";

// The names of the fields still blank in the text, each once, for the notes on the generation record: "officers.address" for a listed person's.
export function blankKeys(live: LiveDocument): string[] {
  return [...new Set(findBlanks(live).map(({ key, person }) => (person ? person.list + "." + key : key)))];
}
