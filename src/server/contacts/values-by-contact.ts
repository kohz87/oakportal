import { comparableValue } from "./comparable-value";

// Comparable email and phone values per contact. Every value is kept, so two emails that differ only in case stay two
// entries, the same as the fingerprint recordDuplicateDecision stored.
export function valuesByContact(details: readonly { contactId: string | null; detailType: string; value: string }[]): Map<string, string[]> {
  const byContact = new Map<string, string[]>();
  for (const detail of details) {
    if (!detail.contactId) continue;
    if (detail.detailType !== "EMAIL" && detail.detailType !== "PHONE") continue;
    const values = byContact.get(detail.contactId) ?? [];
    values.push(comparableValue(detail.detailType, detail.value));
    byContact.set(detail.contactId, values);
  }
  return byContact;
}

