import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { COVERAGE_ISSUE_LABELS } from "../billing-constants";
import { findRepeatedPeriodKeys } from "../generate/find-repeated-period-keys";
import { coverageIssueMessage } from "./coverage-issue-message";

export type CoverageIssueRow = {
  id: string;
  companyName: string;
  serviceName: string;
  familyName: string;
  type: string;
  label: string;
  message: string;
  severity: "ERROR" | "WARNING";
};

export type BillingCoverageBanner = {
  // Services with no fee line at all: the banner's headline.
  servicesWithoutSchedule: number;
  // Services with any unresolved error.
  servicesNeedingSetup: number;
  // Charges (a fee line and period) that have more than one live row, whatever their status, date or amount. Counted by the database at read time.
  duplicateCharges: number;
  issues: CoverageIssueRow[];
};

// The open coverage issues for the billing banner.
export async function listBillingCoverage(ctx: Ctx): Promise<BillingCoverageBanner> {
  await requirePermission(ctx, "billing", "read");
  const db = getScopedDb(ctx);
  const rows = await db.billingCoverageIssue.findMany({
    where: { resolvedAt: null },
    orderBy: [{ severity: "asc" }, { firstDetectedAt: "asc" }],
    select: { id: true, type: true, severity: true, clientServiceId: true, companyId: true },
  });
  const repeated = await findRepeatedPeriodKeys(db);
  const serviceIds = [...new Set(rows.map((row) => row.clientServiceId))];
  const companyIds = [...new Set(rows.map((row) => row.companyId))];
  const [services, companies] = await Promise.all([
    db.clientService.findMany({ where: { id: { in: serviceIds } }, select: { id: true, serviceName: true, familyName: true } }),
    db.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }),
  ]);
  const serviceById = new Map(services.map((row) => [row.id, row]));
  const companyById = new Map(companies.map((row) => [row.id, row]));
  const issues: CoverageIssueRow[] = rows.map((row) => ({
    id: row.id,
    companyName: companyById.get(row.companyId)?.name ?? "",
    serviceName: serviceById.get(row.clientServiceId)?.serviceName ?? "",
    familyName: serviceById.get(row.clientServiceId)?.familyName ?? "",
    type: row.type,
    label: COVERAGE_ISSUE_LABELS[row.type],
    message: coverageIssueMessage(row.type),
    severity: row.severity,
  }));
  const errors = rows.filter((row) => row.severity === "ERROR");
  const withoutFee = new Set(rows.filter((row) => row.type === "MISSING_FEE_LINES").map((row) => row.clientServiceId));
  return {
    servicesWithoutSchedule: withoutFee.size,
    servicesNeedingSetup: new Set(errors.map((row) => row.clientServiceId)).size,
    duplicateCharges: repeated.length,
    issues,
  };
}
