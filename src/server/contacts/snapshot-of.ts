import type { Contact } from "@/generated/prisma/client";

// Snapshot kept with the merge: no encrypted value and no hash, only what an audit reviewer needs.
export function snapshotOf(contact: Contact) {
  return {
    id: contact.id,
    contactType: contact.contactType,
    fullName: contact.fullName,
    canonicalName: contact.canonicalName,
    identificationType: contact.identificationType,
    idNumberLast4: contact.idNumberLast4,
    nationality: contact.nationality,
    corporateName: contact.corporateName,
    corporateUen: contact.corporateUen,
    isActive: contact.isActive,
  };
}
