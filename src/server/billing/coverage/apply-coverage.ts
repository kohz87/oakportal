import type { ScopedTx } from "@/lib/db/scoped-types";
import { toJsonInput } from "../json-input";
import type { CoverageCounts } from "./coverage-counts";
import type { CoverageIssue } from "./coverage-types";

// Opens new coverage issues, keeps the ones still present, and resolves the stored ones that are no longer found.
export async function applyCoverage(tx: ScopedTx, workspaceId: string, found: CoverageIssue[]): Promise<CoverageCounts> {
  const now = new Date();
  const stored = await tx.billingCoverageIssue.findMany({ where: { resolvedAt: null }, select: { id: true, clientServiceId: true, issueKey: true } });
  const matched = new Set<string>();
  let opened = 0;
  for (const issue of found) {
    const existing = stored.find((row) => row.clientServiceId === issue.clientServiceId && row.issueKey === issue.issueKey);
    if (existing) {
      matched.add(existing.id);
      await tx.billingCoverageIssue.update({ where: { id: existing.id }, data: { severity: issue.severity, lastDetectedAt: now } });
      continue;
    }
    await tx.billingCoverageIssue.create({
      data: {
        workspaceId,
        companyId: issue.companyId,
        clientServiceId: issue.clientServiceId,
        feeLineId: issue.feeLineId,
        type: issue.type,
        severity: issue.severity,
        issueKey: issue.issueKey,
        details: toJsonInput({}),
        firstDetectedAt: now,
        lastDetectedAt: now,
      },
    });
    opened += 1;
  }
  const gone = stored.filter((row) => !matched.has(row.id));
  if (gone.length > 0) {
    await tx.billingCoverageIssue.updateMany({ where: { id: { in: gone.map((row) => row.id) } }, data: { resolvedAt: now } });
  }
  return { opened, resolved: gone.length, open: found.length };
}
