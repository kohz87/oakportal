import { fieldLabel } from "@/lib/labels/field-label";
import { REPEAT_BLOCKS } from "@/lib/templates/placeholder-catalogue";
import { PERSON_FIELDS } from "@/lib/templates/repeats/person-fields";
import { listRepeat } from "./people/list-repeat";
import { personFieldKey } from "./people/person-field-key";

// What one detail of a listed person is called: "ID number" for the officers' idNumber, "Address" for a director's address.
export function personFieldLabel(list: string, key: string): string {
  const known = Object.values(PERSON_FIELDS).flat().find((field) => listRepeat(list) !== null && field.key === personFieldKey(list, key));
  if (known) return known.label;
  const block = REPEAT_BLOCKS.find((one) => one.list === list);
  return block?.fields.find((field) => field.key === block.alias + "." + key)?.label ?? fieldLabel(key.replace(/^item\./, ""));
}
