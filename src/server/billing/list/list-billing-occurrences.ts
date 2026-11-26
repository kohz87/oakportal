import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { BILLING_STATUS_TABS, type BillingStatusTab } from "../billing-constants";
import { billingFilterSchema } from "../schemas";
import type { OccurrenceFilter, OccurrenceListResult } from "../billing-types";
import { buildOccurrenceWhere } from "./build-occurrence-where";
import { findFamilyServiceIds } from "./find-family-service-ids";
import { findSearchIds, type SearchIds } from "./search-ids";
import { loadOccurrenceLookups } from "./load-occurrence-lookups";
import { toOccurrenceDto } from "./to-occurrence-dto";

export const DEFAULT_LIST_LIMIT = 2000;

// The billing occurrences in the workspace, filtered by status tab, company, date range, service family and search text, with the count per tab.
// Reads only; agents may read billing.
export async function listBillingOccurrences(
  ctx: Ctx,
  input: OccurrenceFilter = {},
  options: { limit?: number } = {},
): Promise<OccurrenceListResult> {
  await requirePermission(ctx, "billing", "read");
  const filter = parseOrThrow(billingFilterSchema, input);
  const db = getScopedDb(ctx);
  const search: SearchIds | null = filter.q ? await findSearchIds(db, filter.q) : null;
  const todayKey = singaporeDayKey(new Date());
  const familyServiceIds = await findFamilyServiceIds(db, filter.family);
  const scope = { companyId: filter.companyId, search, from: filter.from, to: filter.to, familyServiceIds, todayDayKey: todayKey };
  const [rows, ...tabCounts] = await Promise.all([
    db.billingOccurrence.findMany({
      where: buildOccurrenceWhere({ ...scope, tab: filter.tab }),
      orderBy: [{ operativeExpectedDate: "asc" }, { id: "asc" }],
      take: options.limit ?? DEFAULT_LIST_LIMIT,
    }),
    ...BILLING_STATUS_TABS.map((tab: BillingStatusTab) => db.billingOccurrence.count({ where: buildOccurrenceWhere({ ...scope, tab }) })),
  ]);
  const lookups = await loadOccurrenceLookups(db, rows);
  const counts = Object.fromEntries(BILLING_STATUS_TABS.map((tab, i) => [tab, tabCounts[i]!])) as Record<BillingStatusTab, number>;
  return { items: rows.map((row) => toOccurrenceDto(row, lookups, todayKey)), counts };
}
