import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { buildOakDocAddress } from "@/lib/templates/oak-doc/build-oak-doc-address";
import { firstFinancialYearEnd } from "@/lib/templates/oak-doc/first-financial-year-end";
import { formatPatternDate } from "@/lib/templates/oak-doc/format-pattern-date";

const EMPTY_DETAILS = [
  "company.address.block", "company.address.street", "company.address.level", "company.address.unit", "company.address.building",
  "company.address.postalCode", "company.address.letter", "company.primaryActivity", "company.secondaryActivity",
  "company.auditorName", "company.auditorAddress", "company.firstFinancialYearEnd",
];

// The company details Oakcloud templates print beyond the standard data: the registered address in parts, the main and second
// business activities, the auditor, and the first financial year end. Returns the printed values and the date behind the year end.
export async function loadOakDocCompanyExtras(
  ctx: Ctx,
  input: { companyId: string; incorporationIso: string | null },
): Promise<{ values: Record<string, string>; dates: Record<string, string> }> {
  const db = getScopedDb(ctx);
  const activity = (code: string | null, description: string | null): string => [code?.trim(), description?.trim()].filter(Boolean).join(" | ");
  const [company, address, auditor] = await Promise.all([
    db.company.findFirst({
      where: { id: input.companyId, deletedAt: null },
      select: { primarySsicCode: true, primarySsicDescription: true, secondarySsicCode: true, secondarySsicDescription: true, financialYearEndDay: true, financialYearEndMonth: true },
    }),
    db.companyAddress.findFirst({
      where: { companyId: input.companyId, addressType: "REGISTERED_OFFICE", isCurrent: true },
      select: { block: true, streetName: true, level: true, unit: true, buildingName: true, postalCode: true, country: true },
    }),
    db.companyAuditor.findFirst({ where: { companyId: input.companyId }, select: { name: true, address: true } }),
  ]);
  // Every detail is always set, "" when there is none, so a condition on it (has a second activity?) is false rather than unknown.
  const values: Record<string, string> = {
    ...Object.fromEntries(EMPTY_DETAILS.map((tag) => [tag, ""])),
    ...buildOakDocAddress(address),
  };
  const dates: Record<string, string> = {};
  const primary = activity(company?.primarySsicCode ?? null, company?.primarySsicDescription ?? null);
  const secondary = activity(company?.secondarySsicCode ?? null, company?.secondarySsicDescription ?? null);
  if (primary) values["company.primaryActivity"] = primary;
  if (secondary) values["company.secondaryActivity"] = secondary;
  if (auditor?.name.trim()) values["company.auditorName"] = auditor.name.trim();
  if (auditor?.address?.trim()) values["company.auditorAddress"] = auditor.address.trim();
  const first = firstFinancialYearEnd(input.incorporationIso, company?.financialYearEndDay ?? null, company?.financialYearEndMonth ?? null);
  if (first) {
    values["company.firstFinancialYearEnd"] = formatPatternDate(first) ?? "";
    dates["company.firstFinancialYearEnd"] = first;
  }
  return { values, dates };
}
