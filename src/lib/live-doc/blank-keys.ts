import { findBlanks } from "./find-blanks";
import { liveFieldKey } from "./live-field-key";
import type { LiveDocument } from "./live-document";

// The names of the fields still blank in the text, each once, for the notes on the generation record.
export function blankKeys(live: LiveDocument): string[] {
  return [...new Set(findBlanks(live).map(liveFieldKey))];
}
