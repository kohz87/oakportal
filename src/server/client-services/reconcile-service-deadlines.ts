import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { applyCyclePlanDiff, type CyclePlanDiffCounts } from "./apply-cycle-plan-diff";
import { attachMissingServiceRules } from "./attach-missing-service-rules";
import { excludeMatchedFromPlan } from "./exclude-matched-from-plan";
import { findCompanyDeadlineMatches } from "./find-company-deadline-matches";
import { linkCompanyDeadlinesToService } from "./link-company-deadlines-to-service";
import { planServiceDeadlines } from "./plan-service-deadlines";
import { syncRuleCalculationState } from "./sync-rule-calculation-state";

// rulesAttached: rule rows added because the service had none (only when asked). linked: existing deadlines of the company that now name this service.
export type ReconcileResult = CyclePlanDiffCounts & { warnings: string[]; rulesAttached: number; linked: number };

// attachMissingRules is off unless a caller turns it on: every ordinary trigger (calendar, year end, rule publish, the daily job)
// must only follow the rules a service has, never start rules on it.
const reconcileInputSchema = z.object({ clientServiceId: z.string().min(1), attachMissingRules: z.boolean().default(false) });

// Re-plans one service's cycles and deadlines from the current company facts, calendar and rules, then applies the diff in
// one transaction. With attachMissingRules (needs services:update too) a service with no rule rows first gets the rows of its
// variant. Deadlines the company already holds for the same filing (copied in without a service) are linked to the service
// instead of being made twice; close but not equal ones are held back and reported.
// Needs deadlines:create (a system ctx needs the grant too). Agents never change deadlines.
export async function reconcileServiceDeadlines(ctx: Ctx, input: unknown): Promise<ReconcileResult> {
  const data = parseOrThrow(reconcileInputSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot reconcile deadlines directly.");
  await requirePermission(ctx, "deadlines", "create");
  if (data.attachMissingRules) await requirePermission(ctx, "services", "update");
  const scoped = getScopedDb(ctx);
  const rulesAttached = data.attachMissingRules ? await attachMissingServiceRules(ctx, data.clientServiceId) : 0;
  const plan = await planServiceDeadlines(ctx, data.clientServiceId);
  const matches = await findCompanyDeadlineMatches(scoped, plan.service.companyId, plan.service.id, plan.planned);
  const planned = excludeMatchedFromPlan(plan.planned, new Set([...matches.matchedKeys, ...matches.nearMisses.map((n) => n.key)]));
  const warnings = [...plan.planned.warnings];
  if (plan.unpublishedRuleIds.length > 0) warnings.push(plan.unpublishedRuleIds.length + " deadline rule(s) have no published version, so they plan no deadlines.");
  if (matches.nearMisses.length > 0) warnings.push(matches.nearMisses.length + " planned deadline(s) were held back because the company has a close match; check them.");
  const result = await scoped.$transaction(async (tx) => {
    const diff = await applyCyclePlanDiff(tx, ctx, {
      clientServiceId: plan.service.id,
      companyId: plan.service.companyId,
      calendarId: plan.calendar.calendarId,
      calendarRevision: plan.calendar.revision,
      planned,
      keepRuleIds: new Set(planned.failures.map((f) => f.ruleId)),
    });
    const linked = await linkCompanyDeadlinesToService(tx, ctx, plan.service.id, matches.openIds);
    await syncRuleCalculationState(tx, ctx, plan.service.id, plan.rules, planned.failures);
    return { diff, linked };
  });
  return { ...result.diff, warnings, rulesAttached, linked: result.linked };
}
