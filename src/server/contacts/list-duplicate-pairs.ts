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
  // The database finds the hashes and names held by more than one live contact; only those contacts are loaded.
  const [sharedHashes, sharedNames] = await Promise.all([
    db.contact.groupBy({ by: ["idNumberHash"], where: { deletedAt: null, idNumberHash: { not: null } }, having: { idNumberHash: { _count: { gt: 1 } } } }),
    db.contact.groupBy({ by: ["canonicalName"], where: { deletedAt: null, canonicalName: { not: null } }, having: { canonicalName: { _count: { gt: 1 } } } }),
  ]);
  const hashes = sharedHashes.flatMap((row) => (row.idNumberHash === null ? [] : [row.idNumberHash]));
  const names = sharedNames.flatMap((row) => (row.canonicalName === null ? [] : [row.canonicalName]));
  if (hashes.length === 0 && names.length === 0) return [];
  const live = await db.contact.findMany({
    where: { deletedAt: null, OR: [{ idNumberHash: { in: hashes } }, { canonicalName: { in: names } }] },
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
  const sharedIds = sharedIdentityIds(live);
  const contacts = live.filter((contact) => sharedIds.has(contact.id));
  if (contacts.length < 2) return [];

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
