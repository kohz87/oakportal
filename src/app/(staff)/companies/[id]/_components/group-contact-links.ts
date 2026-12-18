export interface ContactLinkInput {
  id: string;
  relationship: string;
  isPrimary: boolean;
  isPoc: boolean;
  contact: { id: string; fullName: string; contactType: string } | null;
  email: string | null;
  phone: string | null;
  emailCompany?: string;
  phoneCompany?: string;
}

export interface ContactRole {
  linkId: string;
  relationship: string;
  isPrimary: boolean;
  isPoc: boolean;
}

export interface ContactPersonRow {
  /** The contact id, or the link id when the contact was removed. */
  key: string;
  contactId: string | null;
  name: string;
  contactType: string;
  email: string;
  phone: string;
  /** Set when the email or phone is one kept for another company only. */
  emailCompany?: string;
  phoneCompany?: string;
  roles: ContactRole[];
}

// One row per person: a contact who holds several roles at the company (director and shareholder) is listed once with all of them.
export function groupContactLinks(links: readonly ContactLinkInput[]): ContactPersonRow[] {
  const rows = new Map<string, ContactPersonRow>();
  for (const link of links) {
    const key = link.contact ? link.contact.id : link.id;
    const role: ContactRole = { linkId: link.id, relationship: link.relationship, isPrimary: link.isPrimary, isPoc: link.isPoc };
    const row = rows.get(key);
    if (row) {
      row.roles.push(role);
      continue;
    }
    rows.set(key, {
      key,
      contactId: link.contact ? link.contact.id : null,
      name: link.contact ? link.contact.fullName : "Contact removed",
      contactType: link.contact?.contactType ?? "",
      email: link.email ?? "",
      phone: link.phone ?? "",
      ...(link.emailCompany ? { emailCompany: link.emailCompany } : {}),
      ...(link.phoneCompany ? { phoneCompany: link.phoneCompany } : {}),
      roles: [role],
    });
  }
  return [...rows.values()];
}
