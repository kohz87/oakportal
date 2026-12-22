import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { COMPANY_CONDITION_FIELDS } from "../company-condition-fields";

// The facts of one company for the COMPANY_CREATED trigger: "company.id", "company.entityType", "company.status" and "company.riskRating". Only
// these four are read, so no ID number, address or contact detail can reach a condition. Null when the company is gone (or in the recycle bin),
// so the event is skipped with a plain reason.
export async function loadCompanyFacts(ctx: Ctx, companyId: string): Promise<{ facts: Record<string, unknown>; labels: Record<string, string> } | null> {
  const company = await getScopedDb(ctx).company.findFirst({
    where: { id: companyId, deletedAt: null },
    select: { id: true, entityType: true, status: true, riskRating: true },
  });
  if (!company) return null;
  return {
    labels: Object.fromEntries(COMPANY_CONDITION_FIELDS.map((field) => [field.key, field.label])),
    facts: {
      "company.id": company.id,
      "company.entityType": company.entityType,
      "company.status": company.status,
      "company.riskRating": company.riskRating,
    },
  };
}
