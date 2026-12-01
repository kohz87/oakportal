import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { findRepeatedPeriodKeys } from "@/server/billing/generate/find-repeated-period-keys";
import { emptySection } from "./empty-section";
import type { SectionResult } from "./home-item";

// Billing charges that appear more than once (the count the billing page's banner shows), as one Need a fix row that opens
// Money, Billing. The count is the number of duplicated charges; the row says what to do about them.
export async function loadDuplicateChargeItems(ctx: Ctx, companyId?: string): Promise<SectionResult> {
  if (!(await hasPermission(ctx, "billing", "read"))) return emptySection();
  const repeated = await findRepeatedPeriodKeys(getScopedDb(ctx), undefined, companyId);
  if (repeated.length === 0) return emptySection();
  const count = repeated.length;
  return {
    count,
    items: [
      {
        id: "duplicate-charges",
        source: "duplicate-charge",
        title: count + (count === 1 ? " billing charge is duplicated" : " billing charges are duplicated"),
        context: "Don't bill them until they're fixed. Open Billing to see which ones.",
        href: "/money/billing",
        tone: "red",
        companyId: companyId ?? null,
        companyName: null,
        dayKey: null,
        pill: null,
        scoreDrafted: false,
      },
    ],
  };
}
