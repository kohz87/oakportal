import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { comparableValue } from "./comparable-value";
import { decidedCandidateIds } from "./decided-candidate-ids";
import { findDuplicateContactsSchema } from "./schemas";

// Finds other live contacts that may be the same person or company. Two reasons are checked:
// SAME_ID_NUMBER (the keyed hash of the ID number matches, whatever its type) and
// SAME_NAME_AND_CONTACT (same canonical name and at least one shared email or phone).
// Pairs ruled out with a NOT_DUPLICATE decision are left out while both records are unchanged since.
export async function findDuplicateContacts(ctx: Ctx, input: unknown) {
  await requirePermission(ctx, "contacts", "read");
  const { contactId } = parseOrThrow(findDuplicateContactsSchema, input);
  const db = getScopedDb(ctx);
  const contact = await db.contact.findFirst({ where: { id: contactId, deletedAt: null } });
  if (!contact) throw new NotFoundError("Contact not found.");

  const reasons = new Map<string, Set<string>>();
  const addReason = (id: string, reason: string) => {
    const set = reasons.get(id) ?? new Set<string>();
    set.add(reason);
    reasons.set(id, set);
  };

  if (contact.idNumberHash) {
    const hits = await db.contact.findMany({
      where: { idNumberHash: contact.idNumberHash, id: { not: contactId }, deletedAt: null },
      select: { id: true },
    });
    for (const hit of hits) addReason(hit.id, "SAME_ID_NUMBER");
  }

  const ownDetails = await db.contactDetail.findMany({
    where: { contactId, deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] } },
    select: { detailType: true, value: true },
  });
  const ownValues = new Set(ownDetails.map((d) => comparableValue(d.detailType, d.value)));
  if (contact.canonicalName && ownValues.size > 0) {
    const sameName = await db.contact.findMany({
      where: { canonicalName: contact.canonicalName, id: { not: contactId }, deletedAt: null },
      select: { id: true },
    });
    if (sameName.length > 0) {
      const otherDetails = await db.contactDetail.findMany({
        where: { contactId: { in: sameName.map((c) => c.id) }, deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] } },
        select: { contactId: true, detailType: true, value: true },
      });
      for (const detail of otherDetails) {
        if (detail.contactId && ownValues.has(comparableValue(detail.detailType, detail.value))) {
          addReason(detail.contactId, "SAME_NAME_AND_CONTACT");
        }
      }
    }
  }

  for (const id of await decidedCandidateIds(db, contactId, [...reasons.keys()])) reasons.delete(id);
  if (reasons.size === 0) return [];
  const matches = await db.contact.findMany({
    where: { id: { in: [...reasons.keys()] }, deletedAt: null },
    select: { id: true, fullName: true, contactType: true },
  });
  return matches.map((match) => ({
    contactId: match.id,
    fullName: match.fullName,
    contactType: match.contactType,
    reasons: [...(reasons.get(match.id) ?? [])],
  }));
}
