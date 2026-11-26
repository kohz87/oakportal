import type { Ctx } from "@/lib/ctx/types";
import { listBillingOccurrences } from "./list-billing-occurrences";

// Every occurrence of one company, newest status ignored, for the company's Billing tab.
export async function listCompanyBilling(ctx: Ctx, companyId: string) {
  return listBillingOccurrences(ctx, { tab: "all", companyId }, { limit: 200 });
}
