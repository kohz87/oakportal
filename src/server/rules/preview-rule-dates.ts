import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { computeOccurrenceDates } from "@/lib/deadlines/compute-occurrence-dates";
import { singaporeMidnight } from "@/lib/deadlines/singapore-midnight";
import type { ComputeOccurrenceInput } from "@/lib/deadlines/types";
import { loadRule } from "./load-rule";
import { loadRuleVersion } from "./load-rule-version";
import { previewRuleSchema } from "./schemas";

// Runs the date engine over a sample period for one version (the current one, the draft, or a named version).
// Nothing is written. Missing sample inputs are reported as a validation error.
export async function previewRuleDates(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(previewRuleSchema, input);
  await requirePermission(ctx, "rules", "read");
  const rule = await loadRule(ctx, data.ruleId);
  const db = getScopedDb(ctx);
  const versionId = data.versionId ?? rule.currentVersionId ?? (await db.deadlineRuleVersion.findFirst({ where: { ruleId: rule.id, state: "DRAFT" } }))?.id;
  if (!versionId) throw new ConflictError("This rule has no version to preview.");
  const version = await loadRuleVersion(db, versionId);
  if (version.ruleId !== rule.id) throw new ConflictError("That version belongs to another rule.");
  const sample = data.sample;
  const engineInput: ComputeOccurrenceInput = {
    ruleVersion: {
      recurrence: version.recurrence,
      applicability: version.applicability,
      businessDayAdjustment: null,
      milestoneTemplates: version.milestones.map((m) => ({
        key: m.milestoneKey,
        label: m.name,
        dateExpression: m.dateExpression,
        generationMode: m.generationMode,
        businessDayAdjustment: m.businessDayAdjustment,
        type: m.type,
        isActive: m.isActive,
      })),
    },
    parameterValues: sample.parameterValues,
    periodStart: singaporeMidnight(sample.periodStart),
    periodEnd: singaporeMidnight(sample.periodEnd),
    financialYearEnd: sample.financialYearEnd,
    incorporationDate: sample.incorporationDate ? singaporeMidnight(sample.incorporationDate) : null,
    holidays: sample.holidays.map((holiday) => singaporeMidnight(holiday)),
  };
  const occurrences = computeOccurrenceDates(engineInput);
  return { ruleId: rule.id, versionId, state: version.state, occurrences };
}
