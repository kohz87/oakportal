import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows, type Row } from "../lib/insert-rows";
import { CONTACTS } from "./contact-data";

/** Contacts and their email and phone details. */
export async function seedContacts(client: Client): Promise<void> {
  await insertRows(client, "contacts", CONTACTS.map((c) => ({
    id: fxid("ct", c.n),
    tenantId: TENANT_ID,
    contactType: c.contactType,
    firstName: c.contactType === "INDIVIDUAL" ? c.fullName.split(" ")[0] : null,
    lastName: c.contactType === "INDIVIDUAL" ? c.fullName.split(" ").slice(1).join(" ") : null,
    fullName: c.fullName,
    canonicalName: c.fullName.toLowerCase().replace(/[^a-z0-9]/g, ""),
    identificationType: c.identificationType,
    identificationNumber: c.identificationNumber,
    nationality: c.nationality,
    dateOfBirth: c.dateOfBirth,
    gender: c.gender,
    corporateName: c.contactType === "CORPORATE" ? c.fullName : null,
    corporateUen: c.corporateUen,
    fullAddress: c.fullAddress,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
  })));

  const details: Row[] = [];
  for (const c of CONTACTS) {
    details.push({
      id: fxid("cd", details.length + 1), tenantId: TENANT_ID, contactId: fxid("ct", c.n), companyId: null,
      detailType: "EMAIL", value: c.email, label: "Work", purposes: [], description: null, displayOrder: 0,
      isPrimary: true, isPoc: false, createdAt: NOW, updatedAt: NOW,
    });
    details.push({
      id: fxid("cd", details.length + 1), tenantId: TENANT_ID, contactId: fxid("ct", c.n), companyId: null,
      detailType: "PHONE", value: c.phone, label: "Mobile", purposes: [], description: null, displayOrder: 1,
      isPrimary: false, isPoc: false, createdAt: NOW, updatedAt: NOW,
    });
  }
  await insertRows(client, "contact_details", details);
}
