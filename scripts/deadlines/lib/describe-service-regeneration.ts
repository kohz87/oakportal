import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { countServicePlanEffect } from "../../../src/server/client-services/count-service-plan-effect";
import { draftVariantRuleRows } from "../../../src/server/client-services/draft-variant-rule-rows";
import { excludeMatchedFromPlan } from "../../../src/server/client-services/exclude-matched-from-plan";
import { findCompanyDeadlineMatches } from "../../../src/server/client-services/find-company-deadline-matches";
import { planServiceDeadlines } from "../../../src/server/client-services/plan-service-deadlines";
import { CALCULATION_FAILED_PREFIX } from "../../../src/server/client-services/sync-rule-calculation-state";
import type { ServiceRegenerationEntry } from "./regenerate-report-types";

// The dry run for one service: the same plan the reconcile builds (with the variant's rule rows standing in when the service
// has none, minus rules with no published version, which the real run does not attach), counted against what the service holds.
// claimedIds holds deadlines an earlier service of the run would already link, so none is counted twice. Reads only; ids, counts
// and reason codes in the answer.
export async function describeServiceRegeneration(ctx: Ctx, clientServiceId: string, serviceVariantId: string, claimedIds: ReadonlySet<string> = new Set()): Promise<ServiceRegenerationEntry> {
  const scoped = getScopedDb(ctx);
  const entry: ServiceRegenerationEntry = {
    workspaceId: ctx.workspaceId, clientServiceId, reasons: [], rulesAttached: 0, created: 0, linked: 0, linkedIds: [], nearMissIds: [], redated: 0, cancelled: 0, kept: 0,
  };
  const saved = await scoped.clientServiceDeadlineRule.findMany({ where: { clientServiceId }, select: { enabled: true, applicabilityState: true, applicabilityReason: true } });
  const all = saved.length === 0 ? await draftVariantRuleRows(scoped, serviceVariantId) : [];
  const drafts = all.filter((d) => d.lastEvaluatedVersionId !== null);
  if (saved.length === 0 && all.length === 0) {
    entry.reasons.push("NO_RULES_ON_VARIANT");
    return entry;
  }
  if (saved.length === 0 && drafts.length < all.length) entry.reasons.push("RULE_NOT_PUBLISHED");
  if (saved.length === 0 && drafts.length === 0) return entry;
  entry.rulesAttached = drafts.length;
  if (saved.length > 0 && saved.every((r) => !r.enabled)) entry.reasons.push("ALL_RULES_OFF");
  const needInput = saved.filter((r) => r.enabled && r.applicabilityState === "MISSING_INPUT" && !(r.applicabilityReason ?? "").startsWith(CALCULATION_FAILED_PREFIX));
  if (needInput.length > 0 || drafts.some((d) => d.applicabilityState === "MISSING_INPUT")) entry.reasons.push("RULES_MISSING_INPUT");
  const plan = await planServiceDeadlines(ctx, clientServiceId, saved.length === 0 ? drafts : undefined);
  if (plan.company.financialYearEndDay === null || plan.company.financialYearEndMonth === null) entry.reasons.push("NO_YEAR_END");
  if (plan.unpublishedRuleIds.length > 0 && !entry.reasons.includes("RULE_NOT_PUBLISHED")) entry.reasons.push("RULE_NOT_PUBLISHED");
  if (plan.rules.length === 0) entry.reasons.push("NO_PLANNABLE_RULES");
  const matches = await findCompanyDeadlineMatches(scoped, plan.service.companyId, clientServiceId, plan.planned, claimedIds);
  const held = new Set([...matches.matchedKeys, ...matches.nearMisses.map((n) => n.key)]);
  const effect = await countServicePlanEffect(ctx, clientServiceId, excludeMatchedFromPlan(plan.planned, held));
  Object.assign(entry, effect, { linked: matches.openIds.length, linkedIds: matches.openIds, nearMissIds: matches.nearMisses.map((n) => n.deadlineId) });
  if (matches.nearMisses.length > 0) entry.reasons.push("CLOSE_MATCHES_HELD_BACK");
  if (entry.reasons.length === 0 && effect.created === 0 && entry.linked === 0 && entry.rulesAttached === 0) entry.reasons.push("NOTHING_TO_ADD");
  return entry;
}
