import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { listLiveFields } from "./list-live-fields";
import type { LiveDocument } from "./live-document";
import { isBlankField } from "./is-blank-field";

// Every place in the text whose field has no value, in order. Sections that are off are not in the text, so they have none.
export function findBlanks(live: LiveDocument): FieldAttrs[] {
  return listLiveFields(live).filter((attrs) => isBlankField(live.state, attrs));
}
