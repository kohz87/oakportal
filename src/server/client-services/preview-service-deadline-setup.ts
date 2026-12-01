import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { idInput } from "@/server/deadlines/schemas";
import { countServicePlanEffect } from "./count-service-plan-effect";
import { draftVariantRuleRows } from "./draft-variant-rule-rows";
import { excludeMatchedFromPlan } from "./exclude-matched-from-plan";
import { findCompanyDeadlineMatches } from "./find-company-deadline-matches";
import { loadSetupService } from "./load-setup-service";
import { planServiceDeadlines } from "./plan-service-deadlines";
import { serviceSetupNotes } from "./service-setup-notes";
import { CALCULATION_FAILED_PREFIX } from "./sync-rule-calculation-state";

export type ServiceDeadlineSetupPreview = {
  /** Deadline rules the service would get from its service type (only when it has none). */
  rulesToAttach: number;
  /** New deadlines it would add. */
  toAdd: number;
  /** Deadlines the client already has for the same filings that would now name this service. */
  toLink: number;
  /** Open deadlines of this service that would move to a new date. */
  toRedate: number;
  /** Open deadlines of this service that are no longer planned and would be cancelled. */
  toCancel: number;
  /** Open deadlines no longer planned that staff worked on: they stay open. */
  kept: number;
  /** Close matches held back for a person to check. */
  heldBack: number;
  /** Why it may add less than expected, in plain words. */
  notes: string[];
  /** False when running the setup would change nothing. */
  canRun: boolean;
};

const previewSchema = z.object({ serviceId: idInput });

// A dry run of setupServiceDeadlines for one active service: the same plan the real run builds, counted against what the service and the
// client hold now. Nothing is written. Needs the same permissions as the setup (services:update and deadlines:create).
export async function previewServiceDeadlineSetup(ctx: Ctx, input: unknown): Promise<ServiceDeadlineSetupPreview> {
  const { serviceId } = parseOrThrow(previewSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot set up deadlines directly.");
  await requirePermission(ctx, "services", "update");
  await requirePermission(ctx, "deadlines", "create");
  const service = await loadSetupService(ctx, serviceId);
  const scoped = getScopedDb(ctx);
  const saved = await scoped.clientServiceDeadlineRule.findMany({ where: { clientServiceId: serviceId }, select: { enabled: true, applicabilityState: true, applicabilityReason: true } });
  // Only a service with no rule rows at all gets the rows of its service type; the real run does the same, minus rules with no published version.
  const all = saved.length === 0 ? await draftVariantRuleRows(scoped, service.serviceVariantId) : [];
  const drafts = all.filter((draft) => draft.lastEvaluatedVersionId !== null);
  const flags = {
    noRulesOnType: saved.length === 0 && all.length === 0,
    ruleNotPublished: saved.length === 0 && drafts.length < all.length,
    allRulesOff: saved.length > 0 && saved.every((rule) => !rule.enabled),
    rulesNeedInput:
      saved.some((rule) => rule.enabled && rule.applicabilityState === "MISSING_INPUT" && !(rule.applicabilityReason ?? "").startsWith(CALCULATION_FAILED_PREFIX)) ||
      drafts.some((draft) => draft.applicabilityState === "MISSING_INPUT"),
    noYearEnd: false,
    noPlannableRules: false,
    heldBack: 0,
  };
  const result: ServiceDeadlineSetupPreview = { rulesToAttach: saved.length === 0 ? drafts.length : 0, toAdd: 0, toLink: 0, toRedate: 0, toCancel: 0, kept: 0, heldBack: 0, notes: [], canRun: false };
  if (saved.length === 0 && drafts.length === 0) {
    result.notes = serviceSetupNotes(flags);
    return result;
  }
  const plan = await planServiceDeadlines(ctx, serviceId, saved.length === 0 ? drafts : undefined);
  flags.noYearEnd = plan.company.financialYearEndDay === null || plan.company.financialYearEndMonth === null;
  flags.noPlannableRules = plan.rules.length === 0;
  flags.ruleNotPublished = flags.ruleNotPublished || plan.unpublishedRuleIds.length > 0;
  const matches = await findCompanyDeadlineMatches(scoped, plan.service.companyId, serviceId, plan.planned);
  const held = new Set([...matches.matchedKeys, ...matches.nearMisses.map((near) => near.key)]);
  const effect = await countServicePlanEffect(ctx, serviceId, excludeMatchedFromPlan(plan.planned, held));
  flags.heldBack = matches.nearMisses.length;
  Object.assign(result, { toAdd: effect.created, toLink: matches.openIds.length, toRedate: effect.redated, toCancel: effect.cancelled, kept: effect.kept, heldBack: flags.heldBack, notes: serviceSetupNotes(flags) });
  result.canRun = result.rulesToAttach + result.toAdd + result.toLink + result.toRedate + result.toCancel > 0;
  return result;
}
