export interface ContactDetailRow {
  contactId: string | null;
  detailType: string;
  value: string;
}

export interface PrimaryDetails {
  email: string | null;
  phone: string | null;
}

// First email and first phone per contact. Rows must already be sorted primary first, then display order.
export function pickPrimaryDetails(rows: readonly ContactDetailRow[]): Map<string, PrimaryDetails> {
  const byContact = new Map<string, PrimaryDetails>();
  for (const row of rows) {
    if (!row.contactId) continue;
    const entry = byContact.get(row.contactId) ?? { email: null, phone: null };
    if (row.detailType === "EMAIL" && entry.email === null) entry.email = row.value;
    if (row.detailType === "PHONE" && entry.phone === null) entry.phone = row.value;
    byContact.set(row.contactId, entry);
  }
  return byContact;
}
