import type { Ctx } from "@/lib/ctx/types";
import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadContactCompanyLinks } from "./load-contact-company-links";
import { contactMergeSummariesSchema } from "./schemas";

export interface ContactMergeSummary {
  contactId: string;
  fullName: string;
  /** The stored mask only ("S****567A"); the full number is never read here. */
  idNumberMasked: string | null;
  emails: string[];
  phones: string[];
  /** Company names; empty when the caller may not read companies. */
  companies: string[];
  createdAt: Date;
}

// What the merge dialog shows side by side so a person can tell the records apart before merging: name, masked ID number,
// emails, phones, companies and when each was created. Returned in the order the ids were given.
export async function getContactMergeSummaries(ctx: Ctx, input: unknown): Promise<ContactMergeSummary[]> {
  await requirePermission(ctx, "contacts", "read");
  const { contactIds } = parseOrThrow(contactMergeSummariesSchema, input);
  const ids = [...new Set(contactIds)];
  const db = getScopedDb(ctx);
  const contacts = await db.contact.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: { id: true, fullName: true, idNumberPrefix: true, idNumberLast4: true, idNumberEncrypted: true, createdAt: true },
  });
  if (contacts.length !== ids.length) throw new NotFoundError("One of these contacts was not found.");
  const details = await db.contactDetail.findMany({
    where: { contactId: { in: ids }, deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] } },
    select: { contactId: true, detailType: true, value: true },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
  });
  const links = await loadContactCompanyLinks(ctx, ids);
  const byId = new Map(contacts.map((contact) => [contact.id, contact]));
  return ids.map((contactId) => {
    const contact = byId.get(contactId);
    if (!contact) throw new NotFoundError("One of these contacts was not found.");
    const own = details.filter((detail) => detail.contactId === contactId);
    return {
      contactId,
      fullName: contact.fullName,
      idNumberMasked: maskIdNumber(contact.idNumberPrefix, contact.idNumberLast4, contact.idNumberEncrypted !== null),
      emails: own.filter((detail) => detail.detailType === "EMAIL").map((detail) => detail.value),
      phones: own.filter((detail) => detail.detailType === "PHONE").map((detail) => detail.value),
      companies: (links.get(contactId) ?? []).map((company) => company.name),
      createdAt: contact.createdAt,
    };
  });
}
