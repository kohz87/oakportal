import type { ScopedTx } from "@/lib/db/scoped-types";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { screeningStatus } from "@/server/contacts/screening/screening-status";

// Sets how the company itself stands after all its own checks. A search without a result changes nothing. It locks the company, so that two changes at once never work from an old list.
export async function updateCompanyScreening(tx: ScopedTx, companyId: string): Promise<void> {
  await tx.company.updateMany({ where: { id: companyId }, data: { updatedAt: new Date() } });
  const rows = await tx.screeningCheck.findMany({ where: { companyId, status: { in: ["CLEAR", "POSSIBLE_MATCH"] }, checkedAt: { not: null } }, select: { status: true, decision: true, checkedAt: true }, orderBy: { checkedAt: "asc" } });
  const facts = rows.map(({ status, decision, checkedAt }) => ({ outcome: status === "CLEAR" ? ("CLEAR" as const) : ("POSSIBLE_MATCH" as const), decision, checkedOn: singaporeDayKey(checkedAt!), createdAt: checkedAt!.toISOString() }));
  if (facts.length > 0) await tx.company.updateMany({ where: { id: companyId }, data: { screeningStatus: screeningStatus(facts), screenedAt: rows.at(-1)!.checkedAt } });
}
