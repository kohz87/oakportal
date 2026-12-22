import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import type { MappingTarget } from "./mapping-targets";

// Date-only columns are read as stored; the others are timestamps, shown as their Singapore day. Both match the company snapshot.
const DATE_ONLY = ["incorporationDate"];

// What the company holds now for the mapped company fields, in the shape intake stores as a current value. Missing company
// means nothing on file. This is the one reader of company values: linking, opening and applying an item all go through it.
export async function loadCompanyCurrentValues(
  ctx: Ctx,
  companyId: string,
  targets: readonly MappingTarget[],
  tx?: ScopedTx,
): Promise<Partial<Record<MappingTarget, unknown>>> {
  const company = await (tx ?? getScopedDb(ctx)).company.findFirst({
    where: { id: companyId },
    select: {
      name: true, displayAlias: true, entityType: true, status: true, riskRating: true,
      primarySsicCode: true, primarySsicDescription: true, secondarySsicCode: true, secondarySsicDescription: true,
      financialYearEndDay: true, financialYearEndMonth: true, incorporationDate: true, registrationDate: true,
      lastAgmDate: true, lastArFiledDate: true, accountsDueDate: true, isGstRegistered: true,
      gstRegistrationNumber: true, gstRegistrationDate: true, isRegisteredCharity: true, charityUEN: true,
    },
  });
  if (!company) return {};
  const row = company as unknown as Record<string, unknown>;
  const values: Partial<Record<MappingTarget, unknown>> = {};
  for (const target of targets) {
    const name = target.slice("company.".length);
    if (!(name in row)) continue;
    const value = row[name];
    values[target] = value instanceof Date ? (DATE_ONLY.includes(name) ? value.toISOString().slice(0, 10) : singaporeDayKey(value)) : value;
  }
  return values;
}
