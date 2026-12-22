import type { Ctx } from "@/lib/ctx/types";
import { listBillingOccurrences } from "./list-billing-occurrences";

// Every occurrence of one company (the first `limit`, 200 unless asked for more), newest status ignored, for the company's Billing tab and Overview.
export async function listCompanyBilling(ctx: Ctx, companyId: string, limit = 200) {
  return listBillingOccurrences(ctx, { tab: "all", companyId }, { limit });
}
