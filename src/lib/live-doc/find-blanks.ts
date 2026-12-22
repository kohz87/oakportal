import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { listLiveFields } from "./list-live-fields";
import type { LiveDocument } from "./live-document";
import { readLiveField } from "./read-live-field";

// Every place in the text whose field has no value, in order. Sections that are off are not in the text, so they have none.
export function findBlanks(live: LiveDocument): FieldAttrs[] {
  return listLiveFields(live).filter((attrs) => !readLiveField(live.state, attrs)?.value.trim());
}
