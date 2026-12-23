import { findBlanks } from "@/lib/live-doc/find-blanks";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";

// The questions a document still has a blank for, by key: its own, or with of what one listed person is asked. The boxes beside the page are marked from this,
// so they always agree with the marks on it and with the number of blanks.
export function openQuestions(live: LiveDocument, of?: { list: string; key: string }): ReadonlySet<string> {
  return new Set(findBlanks(live).flatMap(({ key, person }) => ((of ? person?.list === of.list && personRecordKey(person.key) === of.key : !person) ? [key] : [])));
}
