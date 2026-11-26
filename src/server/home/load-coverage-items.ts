import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadCompanyNames } from "@/server/intake/company-names";
import { coverageIssueMessage } from "@/server/billing/coverage/coverage-issue-message";
import { emptySection } from "./empty-section";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { HomeSource, SectionResult } from "./home-item";
import { instantDayKey } from "./instant-day-key";

// Open billing coverage issues. errorsOnly keeps the blocking ones (Start here); otherwise all are listed (Need a fix).
export async function loadCoverageItems(ctx: Ctx, errorsOnly: boolean): Promise<SectionResult> {
  if (!(await hasPermission(ctx, "billing", "read"))) return emptySection();
  const scoped = getScopedDb(ctx);
  const where = { resolvedAt: null, ...(errorsOnly ? { severity: "ERROR" as const } : {}) };
  const [count, rows] = await Promise.all([
    scoped.billingCoverageIssue.count({ where }),
    scoped.billingCoverageIssue.findMany({
      where,
      orderBy: [{ firstDetectedAt: "asc" }, { id: "asc" }],
      take: HOME_ROW_LIMIT,
      select: { id: true, type: true, severity: true, companyId: true, firstDetectedAt: true },
    }),
  ]);
  const names = await loadCompanyNames(ctx, rows.map((row) => row.companyId));
  const source: HomeSource = errorsOnly ? "coverage-error" : "coverage";
  return {
    count,
    items: rows.map((row) => {
      const companyName = names.get(row.companyId) ?? null;
      const blocking = row.severity === "ERROR";
      return {
        id: "coverage-" + row.id,
        source,
        title: companyName ?? "Billing",
        context: coverageIssueMessage(row.type),
        href: "/money/billing",
        tone: blocking ? ("red" as const) : ("amber" as const),
        companyId: row.companyId,
        companyName,
        dayKey: instantDayKey(row.firstDetectedAt),
        pill: blocking ? "Start here · Billing gap" : null,
        scoreDrafted: false,
      };
    }),
  };
}
