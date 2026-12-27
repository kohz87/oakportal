import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { personSignKey } from "@/lib/live-doc/people/person-sign-key";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";

// The email and the post somebody typed in a letter about its signers and representatives, by whose record they are. An email that is the record's own is not told: e-signing reads it there.
export function typedPeople(state: LiveState): Map<string, { email: string; role: string }> {
  const people = Object.entries(state.people).flatMap(([list, all]) => (isAgreementRepeat(listRepeat(list)) ? all : []));
  const found = new Map<string, { email: string; role: string }>();
  for (const person of people) {
    const key = personRecordKey(personSignKey(person));
    const { email, role } = person.fields;
    const before = found.get(key);
    found.set(key, { email: before?.email || (email?.source === "person" ? email.value.trim() : ""), role: before?.role || (role?.value.trim() ?? "") });
  }
  return found;
}
