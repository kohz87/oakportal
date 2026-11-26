import type { VaultDb } from "./vault-db";

export interface VaultContactView {
  contactId: string;
  fullName: string;
  role: string | null;
}

// People and corporate contacts linked to a document.
export async function loadVaultContacts(db: VaultDb, documentId: string): Promise<VaultContactView[]> {
  const links = await db.documentContactLink.findMany({
    where: { documentId },
    orderBy: { createdAt: "asc" },
    select: { contactId: true, role: true },
  });
  if (links.length === 0) return [];
  const contacts = await db.contact.findMany({
    where: { id: { in: links.map((link) => link.contactId) } },
    select: { id: true, fullName: true },
  });
  const nameById = new Map(contacts.map((contact) => [contact.id, contact.fullName]));
  return links.flatMap((link) => {
    const fullName = nameById.get(link.contactId);
    return fullName ? [{ contactId: link.contactId, fullName, role: link.role }] : [];
  });
}
