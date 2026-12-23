import { PERSON_FIELDS, type PersonField } from "@/lib/templates/repeats/person-fields";
import type { SectionRepeat } from "@/lib/templates/sections/oak-node-schemas";

// The detail Oakportal has of a person of this list whose name shares the most words with that of a field it does not know; null when it shares none with any.
export function nearestPersonField(kind: SectionRepeat, key: string): PersonField | null {
  // The words a name is written of: "numberOfShares" is number, of, shares.
  const wordsOf = (name: string) => name.replace(/([a-z\d])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z\d]+/).filter((word) => word.length > 2);
  const said = wordsOf(key.slice(key.indexOf(".") + 1));
  const shared = (field: PersonField) => wordsOf(field.key.slice(field.key.indexOf(".") + 1)).filter((word) => said.some((one) => one.startsWith(word) || word.startsWith(one))).length;
  const [best] = [...PERSON_FIELDS[kind]].sort((a, b) => shared(b) - shared(a));
  return best && shared(best) > 0 ? best : null;
}
