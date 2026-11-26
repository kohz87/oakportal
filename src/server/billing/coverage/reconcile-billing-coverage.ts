
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { GENERATION_TRANSACTION_OPTIONS } from "../billing-limits";
import { assertPersonCtx } from "../assert-person-ctx";
import { computeCoverageIssues } from "./compute-coverage-issues";
import { applyCoverage } from "./apply-coverage";
import type { CoverageCounts } from "./coverage-counts";
import { loadCoverageServices } from "./load-coverage-services";

export type { CoverageCounts } from "./coverage-counts";

// Brings the stored coverage issues in line with the current billing setup: new problems are opened, problems
// that are no longer found are resolved, and problems still present keep their row (lastDetectedAt moves on).
export async function reconcileBillingCoverage(ctx: Ctx): Promise<CoverageCounts> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "update");
  const found = (await loadCoverageServices(ctx)).flatMap(computeCoverageIssues);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const counts = await applyCoverage(tx, ctx.workspaceId, found);
    if (counts.opened + counts.resolved > 0) {
      await writeAudit(tx, ctx, {
        action: "BILLING_COVERAGE_RECONCILED",
        resource: "billing",
        summary: "Billing coverage: " + counts.opened + " opened, " + counts.resolved + " resolved",
        after: { opened: counts.opened, resolved: counts.resolved, open: counts.open },
      });
    }
    return counts;
  }, GENERATION_TRANSACTION_OPTIONS);
}
