import { db } from "@/lib/db/client";
import { uniqueSuffix } from "./unique-suffix";

// A family, a variant (annual), a published rule with one required parameter and one FILE milestone, and the link.
export async function makeServiceCatalog(workspaceId: string) {
  const suffix = uniqueSuffix();
  const family = await db.serviceFamily.create({
    data: { workspaceId, code: "FAM_" + suffix, name: "Corporate secretarial" },
  });
  const variant = await db.serviceVariant.create({
    data: { workspaceId, familyId: family.id, code: "VAR_" + suffix, name: "Annual compliance", serviceCadence: "ANNUALLY" },
  });
  const rule = await db.deadlineRule.create({
    data: { workspaceId, code: "RULE_" + suffix, name: "Annual return" },
  });
  const version = await db.deadlineRuleVersion.create({
    data: { workspaceId, ruleId: rule.id, version: 1, state: "PUBLISHED", schemaVersion: 1, configHash: "0".repeat(64) },
  });
  await db.deadlineRule.update({ where: { id: rule.id }, data: { currentVersionId: version.id } });
  await db.deadlineRuleParameterDefinition.create({
    data: { workspaceId, ruleVersionId: version.id, key: "ya", label: "Year of assessment", type: "INTEGER", isRequired: true },
  });
  await db.deadlineMilestoneTemplate.create({
    data: {
      workspaceId,
      ruleVersionId: version.id,
      milestoneKey: "FILE",
      name: "File",
      type: "STATUTORY",
      generationMode: "ONCE_PER_CYCLE",
      dateExpression: {},
      businessDayAdjustment: "NONE",
    },
  });
  const link = await db.serviceVariantDeadlineRule.create({
    data: { workspaceId, serviceVariantId: variant.id, ruleId: rule.id, parameterDefaults: {}, scheduleDefaults: [] },
  });
  return { family, variant, rule, version, link };
}
