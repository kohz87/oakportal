import { nestedValues } from "@/lib/templates/nested-values";
import type { TemplateScope } from "@/lib/templates/render-types";
import type { RepeatRow } from "@/lib/templates/repeats/repeat-row";
import type { LiveState } from "./live-state-schema";
import type { CopyOwner } from "./people/copy-owner";
import { personFieldKey } from "./people/person-field-key";
import { personSignKey } from "./people/person-sign-key";
import { printedLiveValue, type IdNumbers } from "./printed-live-value";
import { readLiveField } from "./read-live-field";

// The document's values as a signature block reads them: what a person signs as is written there with {{key}}, as in a template. row holds the
// person whose copy the block stands in, null outside one.
export function liveScope(state: LiveState, owner: CopyOwner | null, idNumbers: IdNumbers): { scope: TemplateScope; row: RepeatRow | null } {
  const data = Object.fromEntries(state.fieldOrder.map((key) => [key, printedLiveValue(readLiveField(state, { key, person: null }), idNumbers)]));
  if (!owner) return { scope: { data, aliases: {} }, row: null };
  const { list, person } = owner;
  const values = Object.fromEntries(Object.keys(person.fields).map((key) => [personFieldKey(list, key), printedLiveValue(readLiveField(state, { key, person: { list, key: person.key } }), idNumbers)]));
  return { scope: { data, aliases: nestedValues(values), ...(state.emptyDetails ? { emptyDetails: true as const } : {}) }, row: { key: personSignKey(person), values } };
}
