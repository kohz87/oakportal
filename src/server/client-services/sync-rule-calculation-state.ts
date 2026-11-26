import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTransactionClient } from "./apply-cycle-plan-diff";

// Reason text set when the date engine could not calculate a rule. Only rules carrying it are put back to APPLICABLE.
export const CALCULATION_FAILED_PREFIX = "Dates could not be calculated: ";

export type RuleStateRow = { ruleId: string; applicabilityState: string; applicabilityReason: string | null };

// Marks rules the date engine could not calculate as MISSING_INPUT (with the reason), and puts rules that were
// marked this way and now calculate back to APPLICABLE. Rules that are MISSING_INPUT for other reasons are untouched.
// Returns the number of rules changed. Audited only when something changed.
export async function syncRuleCalculationState(
  tx: ScopedTransactionClient,
  ctx: Ctx,
  clientServiceId: string,
  rules: RuleStateRow[],
  failures: { ruleId: string; message: string }[],
): Promise<number> {
  const failed = new Map(failures.map((f) => [f.ruleId, f.message] as const));
  let changed = 0;
  for (const rule of rules) {
    const message = failed.get(rule.ruleId);
    if (message !== undefined && rule.applicabilityState === "APPLICABLE") {
      await tx.clientServiceDeadlineRule.updateMany({
        where: { clientServiceId, ruleId: rule.ruleId },
        data: { applicabilityState: "MISSING_INPUT", applicabilityReason: CALCULATION_FAILED_PREFIX + message },
      });
      changed++;
    } else if (
      message === undefined &&
      rule.applicabilityState === "MISSING_INPUT" &&
      rule.applicabilityReason?.startsWith(CALCULATION_FAILED_PREFIX)
    ) {
      await tx.clientServiceDeadlineRule.updateMany({
        where: { clientServiceId, ruleId: rule.ruleId },
        data: { applicabilityState: "APPLICABLE", applicabilityReason: null },
      });
      changed++;
    }
  }
  if (changed > 0) {
    await writeAudit(tx, ctx, {
      action: "SERVICE_RULE_STATE_SYNCED",
      resource: "services",
      resourceId: clientServiceId,
      summary: changed + " rule(s) changed between calculated and missing input",
      after: { failures },
    });
  }
  return changed;
}
