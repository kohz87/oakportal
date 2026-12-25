import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { financialYearEndText } from "@/lib/templates/financial-year-end-text";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { inOfficeWhere } from "@/server/companies/in-office-where";
import { startGenerationBatchSchema } from "../schemas";

const inputSchema = z.object({ companyIds: startGenerationBatchSchema.shape.companyIds });

// A company's main details, as its documents would print them. Null and empty when its record has none.
export type CompanySummary = { uen: string; registeredAddress: string | null; financialYearEnd: string | null; directors: string[]; secretaries: string[]; shareholders: string[] };

// The main details of the chosen companies, by company, in four queries however many there are. Names only: nothing about a person, and
// nothing from the contacts. A company that is gone, or another workspace's, is left out. Officers and shareholders are the current ones, as
// in load-company-snapshot.ts.
export async function loadCompanySummaries(ctx: Ctx, input: unknown): Promise<Record<string, CompanySummary>> {
  const { companyIds } = parseOrThrow(inputSchema, input);
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const current = { companyId: { in: companyIds }, isCurrent: true };
  const [companies, addresses, officers, holders] = await Promise.all([
    db.company.findMany({ where: { id: { in: companyIds }, deletedAt: null }, select: { id: true, uen: true, financialYearEndDay: true, financialYearEndMonth: true } }),
    db.companyAddress.findMany({ where: { ...current, addressType: "REGISTERED_OFFICE" }, select: { companyId: true, fullAddress: true } }),
    db.companyOfficer.findMany({ where: { companyId: { in: companyIds }, ...inOfficeWhere() }, orderBy: { name: "asc" }, select: { companyId: true, name: true, role: true } }),
    db.companyShareholder.findMany({ where: current, orderBy: { name: "asc" }, select: { companyId: true, name: true } }),
  ]);
  return Object.fromEntries(
    companies.map((company): [string, CompanySummary] => {
      const names = (rows: readonly { companyId: string; name: string }[]) => [...new Set(rows.filter((row) => row.companyId === company.id).map((row) => row.name))];
      return [
        company.id,
        {
          uen: company.uen,
          registeredAddress: addresses.find((row) => row.companyId === company.id)?.fullAddress.trim() || null,
          financialYearEnd: financialYearEndText(company.financialYearEndDay, company.financialYearEndMonth),
          directors: names(officers.filter((row) => row.role.includes("DIRECTOR"))),
          secretaries: names(officers.filter((row) => row.role === "SECRETARY")),
          shareholders: names(holders),
        },
      ];
    }),
  );
}
