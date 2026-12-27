import type { ScopedTx } from "@/lib/db/scoped-types";

// What an agreement and the letter that goes for signing stand at, to see under the lock whether either changed since they were checked: whether they are open and final, what the letter says (its revision) and what the agreement's services say.
export async function readSigningStamp(db: Pick<ScopedTx, "serviceAgreement" | "serviceAgreementItem" | "serviceAgreementItemEntity" | "generatedDocument">, agreementId: string, letterId: string): Promise<string> {
  const agreement = await db.serviceAgreement.findFirst({ where: { id: agreementId }, select: { status: true } });
  const items = await db.serviceAgreementItem.findMany({ where: { agreementId }, orderBy: { id: "asc" } });
  const companies = await db.serviceAgreementItemEntity.findMany({ where: { itemId: { in: items.map(({ id }) => id) } }, orderBy: { id: "asc" } });
  const letter = await db.generatedDocument.findFirst({ where: { id: letterId, deletedAt: null }, select: { status: true, revision: true } });
  return JSON.stringify([agreement, items, companies, letter]);
}
