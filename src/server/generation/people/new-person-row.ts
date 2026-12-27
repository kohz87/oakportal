import { personItem } from "@/lib/templates/oak-doc/person-item";
import type { RepeatPerson } from "@/lib/templates/repeats/to-repeat-rows";

// Somebody no record knows (isNewPerson) as a list starts with them: every detail blank and a person's to type.
export function newPersonRow(namespace: string, key: string): RepeatPerson {
  const nothing = { name: "", role: "", rawRole: "", email: "", phone: "", address: "", identificationNumber: "", idLabel: "", isCorporate: false, nationality: "", appointmentDate: null };
  return { key, values: personItem(namespace, nothing).values, typed: true };
}
