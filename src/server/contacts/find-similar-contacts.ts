import { nameMatchKey } from "@/lib/contacts/name-match-key";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { comparableValue } from "./comparable-value";
import { findSimilarContactsSchema } from "./schemas";

const MAX_MATCHES = 3;

export interface SimilarContact {
  contactId: string;
  fullName: string;
  contactType: string;
  why: "SIMILAR_NAME" | "SAME_EMAIL" | "SAME_PHONE";
}

// Before a contact is created: live contacts with the same name (ignoring case, spacing, punctuation, brackets and
// company endings such as "Pte. Ltd." or "(ACRA)"), or the same email or phone. Up to three, name matches first.
// It only warns; nothing here stops the contact being created. Without contacts:read it finds nothing.
export async function findSimilarContacts(ctx: Ctx, input: unknown): Promise<SimilarContact[]> {
  const { fullName, email, phone } = parseOrThrow(findSimilarContactsSchema, input);
  // Someone who can add contacts but not read them gets no warning (and no error): the check would only expose names.
  if (!(await hasPermission(ctx, "contacts", "read"))) return [];
  const db = getScopedDb(ctx);
  const key = nameMatchKey(fullName);
  const found: SimilarContact[] = [];
  if (key) {
    const everyone = await db.contact.findMany({ where: { deletedAt: null }, select: { id: true, fullName: true, contactType: true } });
    for (const other of everyone) {
      if (nameMatchKey(other.fullName) === key) found.push({ contactId: other.id, fullName: other.fullName, contactType: other.contactType, why: "SIMILAR_NAME" });
    }
  }
  const wantedEmail = email ? comparableValue("EMAIL", email) : "";
  const phoneDigits = phone ? comparableValue("PHONE", phone) : "";
  if (wantedEmail || phoneDigits.length >= 6) {
    // The database narrows by the email, or by the last four phone digits as typed; the exact comparison is done here.
    const details = await db.contactDetail.findMany({
      where: {
        deletedAt: null,
        contactId: { not: null },
        OR: [
          ...(wantedEmail ? [{ detailType: "EMAIL" as const, value: { equals: wantedEmail, mode: "insensitive" as const } }] : []),
          ...(phoneDigits.length >= 6 ? [{ detailType: "PHONE" as const, value: { contains: phoneDigits.slice(-4) } }] : []),
        ],
      },
      select: { contactId: true, detailType: true, value: true },
    });
    const owners = await db.contact.findMany({
      where: { deletedAt: null, id: { in: details.flatMap((detail) => (detail.contactId ? [detail.contactId] : [])) } },
      select: { id: true, fullName: true, contactType: true },
    });
    const ownerById = new Map(owners.map((owner) => [owner.id, owner]));
    for (const detail of details) {
      const stored = comparableValue(detail.detailType, detail.value);
      // A phone number matches with or without the country code, so one ending the other counts.
      const same = detail.detailType === "EMAIL" ? stored === wantedEmail : stored.endsWith(phoneDigits) || phoneDigits.endsWith(stored);
      const owner = detail.contactId ? ownerById.get(detail.contactId) : undefined;
      if (!same || !owner || stored === "") continue;
      const why = detail.detailType === "EMAIL" ? "SAME_EMAIL" : "SAME_PHONE";
      if (found.some((hit) => hit.contactId === owner.id)) continue;
      found.push({ contactId: owner.id, fullName: owner.fullName, contactType: owner.contactType, why });
    }
  }
  return found.slice(0, MAX_MATCHES);
}
