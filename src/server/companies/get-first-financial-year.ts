import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { firstFyeDay } from "@/lib/companies/first-fye-day";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { companyIdOnlySchema } from "./schemas";

// The year of the company's first financial year end, by one rule: the end of the earliest stored period that starts on
// the incorporation date; otherwise the year the year end rule gives for the incorporation date; otherwise null.
export async function getFirstFinancialYear(ctx: Ctx, input: unknown): Promise<number | null> {
  const { companyId } = parseOrThrow(companyIdOnlySchema, input);
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const company = await db.company.findFirst({ where: { id: companyId, deletedAt: null } });
  if (!company) throw new NotFoundError("Company not found.");
  if (!company.incorporationDate) return null;
  const stored = await db.companyFinancialPeriod.findMany({
    where: { companyId, periodStart: company.incorporationDate },
    select: { periodStart: true, periodEnd: true },
  });
  const end = firstFyeDay(company.incorporationDate, company.financialYearEndDay, company.financialYearEndMonth, stored);
  return end ? Number(end.slice(0, 4)) : null;
}
