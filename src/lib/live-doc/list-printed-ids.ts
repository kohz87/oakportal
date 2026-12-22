import { listLiveFields } from "./list-live-fields";
import type { LiveDocument } from "./live-document";
import { personFieldKey } from "./people/person-field-key";
import { readLiveField } from "./read-live-field";

// The ID numbers the text prints: whose each one is, how it is stored (masked) and the field's name as the audit gives it ("officer.idNumber"). A section that is off
// is not in the text, so its numbers are never read.
export function listPrintedIds(live: LiveDocument): { idKey: string; field: string; value: string }[] {
  return listLiveFields(live).flatMap((attrs) => {
    const { idKey, value } = readLiveField(live.state, attrs) ?? {};
    return idKey && value !== undefined ? [{ idKey, value, field: attrs.person ? personFieldKey(attrs.person.list, attrs.key) : attrs.key }] : [];
  });
}
