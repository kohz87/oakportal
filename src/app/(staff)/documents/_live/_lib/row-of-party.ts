import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { isNewPerson } from "@/lib/templates/party/is-new-person";
import type { Party } from "@/lib/templates/party/party-types";
import type { LivePeopleRow } from "./live-people-lists";

// The row somebody has in a list already, whichever way they came there: by the same key, by one of their posts on the company's record (everyone), or typed with their email.
export function rowOfParty(party: Party, rows: readonly LivePeopleRow[], people: readonly LivePerson[], everyone: readonly Party[]): LivePeopleRow | undefined {
  const known = everyone.find((one) => one.key === party.key || one.records?.includes(party.key));
  const keys = new Set([party.key, ...(party.records ?? []), ...(known ? [known.key, ...(known.records ?? [])] : [])]);
  const email = party.detail?.trim().toLowerCase();
  const typed = email ? people.find((one) => isNewPerson(one.key) && one.fields.email?.value.trim().toLowerCase() === email) : undefined;
  return rows.find(({ key }) => keys.has(key)) ?? rows.find(({ key }) => typed && personRecordKey(typed.key) === key);
}
