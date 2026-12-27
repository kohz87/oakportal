import { isIdName } from "@/lib/live-doc/is-id-name";
import type { LivePerson } from "@/lib/live-doc/live-state-schema";

// Who of a company's list as it is now (now) is not yet among those a document knows (known): each row stands for one person, so two of one name stay two. Rows are paired by whose record they were read from. Only a row that
// does not say (a company, whose number is shown whole, or one without a number) is paired by its number, then by its name, and with one other only.
export function joinedListedPeople(known: readonly LivePerson[], now: readonly LivePerson[]): LivePerson[] {
  const nameOf = (one: LivePerson) => (one.fields.name?.value ?? "").trim().toLowerCase();
  const numberOf = (one: LivePerson) => (one.idKey ? "" : (Object.entries(one.fields).find(([key, { value }]) => isIdName(key) && value.trim() !== "")?.[1].value.trim() ?? ""));
  const ways = [
    (a: LivePerson, b: LivePerson) => a.idKey !== null && a.idKey === b.idKey,
    (a: LivePerson, b: LivePerson) => numberOf(a) !== "" && numberOf(a) === numberOf(b),
    (a: LivePerson, b: LivePerson) => (!a.idKey || !b.idKey) && (numberOf(a) === "" || numberOf(b) === "") && nameOf(a) === nameOf(b),
  ];
  const free = [...known];
  let left = [...now];
  for (const isSame of ways) {
    left = left.filter((person) => {
      const at = free.findIndex((one) => isSame(one, person));
      if (at >= 0) free.splice(at, 1);
      return at < 0;
    });
  }
  return left;
}
