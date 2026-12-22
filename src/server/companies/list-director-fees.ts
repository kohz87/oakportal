import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { requirePermission } from "@/lib/permissions/require-permission";

export type DirectorFeesRow = { id: string; financialYearEnd: string; amountCents: string; currency: string };

// The directors' fees kept for a company, one total per financial year, newest year first. Needs companies:read.
export async function listDirectorFees(ctx: Ctx, companyId: string): Promise<DirectorFeesRow[]> {
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const company = await db.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
  if (!company) return [];
  const rows = await db.companyDirectorFee.findMany({
    where: { companyId },
    orderBy: { financialYearEnd: "desc" },
    select: { id: true, financialYearEnd: true, amountCents: true, currency: true },
  });
  return rows.map((row) => ({ id: row.id, financialYearEnd: storedDayKey(row.financialYearEnd), amountCents: String(row.amountCents), currency: row.currency }));
}
