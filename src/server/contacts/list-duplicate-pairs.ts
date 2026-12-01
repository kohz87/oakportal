import { maskIdNumber } from "@/lib/crypto/id-number/mask-id-number";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { collectDuplicatePairs, type DuplicatePair } from "./collect-duplicate-pairs";
import { orderPairByMaster, type MasterReason, type MasterStats } from "./order-pair-by-master";
import { sharedIdentityIds } from "./shared-identity-ids";

export interface DuplicatePairView extends DuplicatePair {
  leftIdNumberMasked: string | null;
  rightIdNumberMasked: string | null;
  // The left record is the one that stays in a merge. Why: more company links, or the older record, or id order.
  leftStaysBecause: MasterReason;
  leftLinkCount: number;
  rightLinkCount: number;
}

// Every open duplicate pair in the workspace, for the Review duplicates page. The left record of each pair is the one
// that stays in a merge (more company links, then the older record). Four scoped queries whatever the
// number of pairs: live contacts with a hash or name, their email and phone values, and the NOT_DUPLICATE decisions
// between them. Nothing is decrypted; ID numbers show only the stored mask.
export async function listDuplicatePairs(ctx: Ctx): Promise<DuplicatePairView[]> {
  await requirePermission(ctx, "contacts", "read");
  const db = getScopedDb(ctx);
  // Names are compared loosely (case, spacing, punctuation, brackets, company endings), which the database cannot do, so
  // every live contact's name and hash is read first; only the contacts that share one with another are loaded in full.
  const everyone = await db.contact.findMany({ where: { deletedAt: null }, select: { id: true, fullName: true, idNumberHash: true } });
  const candidateIds = sharedIdentityIds(everyone);
  if (candidateIds.size < 2) return [];
  const live = await db.contact.findMany({
    where: { deletedAt: null, id: { in: [...candidateIds] } },
    select: {
      id: true,
      fullName: true,
      contactType: true,
      canonicalName: true,
      idNumberHash: true,
      idNumberPrefix: true,
      idNumberLast4: true,
      idNumberEncrypted: true,
      createdAt: true,
    },
  });
  const contacts = live;

  const ids = contacts.map((contact) => contact.id);
  const [details, decisions, links] = await Promise.all([
    db.contactDetail.findMany({
      where: { contactId: { in: ids }, deletedAt: null, detailType: { in: ["EMAIL", "PHONE"] } },
      select: { contactId: true, detailType: true, value: true },
    }),
    db.contactDuplicateDecision.findMany({
      where: { decision: "NOT_DUPLICATE", leftContactId: { in: ids }, rightContactId: { in: ids } },
      select: { leftContactId: true, rightContactId: true, decision: true, leftFingerprint: true, rightFingerprint: true },
    }),
    db.companyContact.findMany({
      where: { contactId: { in: ids }, deletedAt: null, company: { deletedAt: null } },
      select: { contactId: true, companyId: true },
    }),
  ]);
  const companiesByContact = new Map<string, Set<string>>();
  for (const link of links) {
    const set = companiesByContact.get(link.contactId) ?? new Set<string>();
    set.add(link.companyId);
    companiesByContact.set(link.contactId, set);
  }
  const stats = new Map<string, MasterStats>(
    contacts.map((contact) => [contact.id, { linkCount: companiesByContact.get(contact.id)?.size ?? 0, createdAt: contact.createdAt }]),
  );

  const masks = new Map(
    contacts.map((contact) => [
      contact.id,
      maskIdNumber(contact.idNumberPrefix, contact.idNumberLast4, contact.idNumberEncrypted !== null),
    ]),
  );
  return collectDuplicatePairs(contacts, details, decisions).map((found) => {
    const { pair, reason } = orderPairByMaster(
      found,
      stats.get(found.leftContactId) as MasterStats,
      stats.get(found.rightContactId) as MasterStats,
    );
    return {
      ...pair,
      leftIdNumberMasked: masks.get(pair.leftContactId) ?? null,
      rightIdNumberMasked: masks.get(pair.rightContactId) ?? null,
      leftStaysBecause: reason,
      leftLinkCount: stats.get(pair.leftContactId)?.linkCount ?? 0,
      rightLinkCount: stats.get(pair.rightContactId)?.linkCount ?? 0,
    };
  });
}
