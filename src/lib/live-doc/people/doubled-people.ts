import type { LivePerson } from "@/lib/live-doc/live-state-schema";
import { isNewPerson } from "@/lib/templates/party/is-new-person";
import { personRecordKey } from "./person-record-key";

// Who stands twice in a list, each time as the two entries: one record under two keys (personOf: whose record a key is), or somebody typed with the email of another. Two people of the records may share an email, and
// whoever was typed in another's place is nobody of the records.
export function doubledPeople(people: readonly LivePerson[], personOf: (key: string) => string = (key) => key): [LivePerson, LivePerson][] {
  const emailOf = (one: LivePerson) => one.fields.email?.value.trim().toLowerCase() ?? "";
  const listed = people.filter((one, i) => !one.other && people.findIndex((other) => personRecordKey(other.key) === personRecordKey(one.key)) === i);
  return listed.flatMap((one, i) =>
    listed.slice(i + 1).flatMap((other): [LivePerson, LivePerson][] => {
      const isTyped = isNewPerson(one.key) || isNewPerson(other.key);
      const isSame = isTyped ? emailOf(one) !== "" && emailOf(one) === emailOf(other) : personOf(personRecordKey(one.key)) === personOf(personRecordKey(other.key));
      return isSame ? [[one, other]] : [];
    }),
  );
}
