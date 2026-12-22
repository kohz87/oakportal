import type { BillingFrequency } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { sgToday } from "@/lib/deadlines/sg-today";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { CompanyFee } from "@/lib/templates/company-answers/company-answer-types";
import { formatMoneyCents } from "@/lib/time/format-money-cents";

const FREQUENCY: Record<BillingFrequency, string> = { MONTHLY: "a month", QUARTERLY: "a quarter", SEMI_ANNUALLY: "every six months", ANNUALLY: "a year", ONE_TIME: "one time", CUSTOM: "" };

// The active fees on a company's active services, as "Nominee director service, S$2,400 a year", with the amount each prints. A fee priced
// by quantity is listed with no amount. Null, and nothing read, for someone who may not see fees (billing:read). A service that has ended,
// or is paused, and a fee included at no charge are left out.
export async function listCompanyFees(ctx: Ctx, companyId: string): Promise<(CompanyFee & { amount: string | null })[] | null> {
  if (!(await hasPermission(ctx, "billing", "read"))) return null;
  const db = getScopedDb(ctx);
  const services = await db.clientService.findMany({
    where: { companyId, deletedAt: null, status: "ACTIVE", OR: [{ endDate: null }, { endDate: { gte: sgToday() } }] },
    orderBy: [{ serviceName: "asc" }, { id: "asc" }],
    select: { id: true, serviceName: true, familyName: true },
  });
  const lines = await db.clientServiceFeeLine.findMany({
    where: { clientServiceId: { in: services.map((service) => service.id) }, deletedAt: null, isActive: true, isIncluded: false },
    orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    select: { id: true, clientServiceId: true, description: true, amountCents: true, currency: true, billingFrequency: true, customFrequencyLabel: true, tieredPricing: true },
  });
  return services.flatMap((service) => {
    const own = lines.filter((line) => line.clientServiceId === service.id);
    return own.map((line) => {
      // Any stored pricing table counts, even one that cannot be read: its amount must never be taken for a fixed fee.
      const fixed = line.tieredPricing === null;
      const amount = fixed ? formatMoneyCents(Number(line.amountCents), line.currency) : null;
      const often = line.billingFrequency === "CUSTOM" ? (line.customFrequencyLabel ?? "") : FREQUENCY[line.billingFrequency];
      const name = own.length === 1 ? service.serviceName : service.serviceName + ": " + line.description;
      const price = amount ? [amount.replace(/\.00$/, ""), often].filter(Boolean).join(" ") : "priced by quantity";
      return { id: line.id, label: name + ", " + price, service: service.serviceName, family: service.familyName, fixed, amount };
    });
  });
}
