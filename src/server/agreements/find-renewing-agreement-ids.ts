import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { agreementRenewalDate } from "./agreement-renewal-date";
import { agreementEffectiveDay } from "./agreement-effective-day";
import { isRenewingSoon } from "./is-renewing-soon";

// Ids of the effective agreements renewing within 60 days, found before the list's row cap. The caller has checked billing:read;
// this query does not check it again.
export async function findRenewingAgreementIds(ctx: Ctx, where: Prisma.ServiceAgreementWhereInput, today: string): Promise<string[]> {
  const rows = await getScopedDb(ctx).serviceAgreement.findMany({
    where: { AND: [where, { status: "EFFECTIVE" }] },
    select: { id: true, effectiveDate: true, activatedAt: true, termMonths: true },
  });
  return rows
    .filter((row) => isRenewingSoon(agreementRenewalDate(agreementEffectiveDay(row), row.termMonths), today))
    .map((row) => row.id);
}
