import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { listRepeat } from "./people/list-repeat";
import { personFieldKey } from "./people/person-field-key";

// The name of a live field in the notes on the generation record: "officers.address" for a person of a list an {{#each}} wrote out, "director.address" for one a section repeats for, as the template names it.
export function liveFieldKey({ key, person }: FieldAttrs): string {
  if (!person) return key;
  return listRepeat(person.list) ? personFieldKey(person.list, key) : person.list + "." + key;
}
