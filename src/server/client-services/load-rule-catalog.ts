import type { getScopedDb } from "@/lib/db/scoped";

type ScopedDb = ReturnType<typeof getScopedDb>;

export type CatalogMilestone = {
  milestoneKey: string;
  name: string;
  type: string;
  generationMode: string;
  dateExpression: unknown;
  businessDayAdjustment: string;
};
export type CatalogVersion = {
  id: string;
  recurrence: unknown;
  applicability: unknown;
  parameterDefinitions: { key: string; isRequired: boolean; defaultValue: unknown }[];
  milestoneTemplates: CatalogMilestone[];
};
export type CatalogEntry = { ruleId: string; code: string; name: string; version: CatalogVersion | null };

// The current published version of each rule, with its parameters and milestones. Separate scoped queries, no includes.
export async function loadRuleCatalog(scoped: ScopedDb, ruleIds: string[]): Promise<Map<string, CatalogEntry>> {
  const unique = [...new Set(ruleIds)];
  const rules = await scoped.deadlineRule.findMany({
    where: { id: { in: unique } },
    select: { id: true, code: true, name: true, currentVersionId: true },
  });
  const versionIds = rules.flatMap((r) => (r.currentVersionId ? [r.currentVersionId] : []));
  const [versions, params, milestones] = await Promise.all([
    scoped.deadlineRuleVersion.findMany({
      where: { id: { in: versionIds } },
      select: { id: true, ruleId: true, recurrence: true, applicability: true },
    }),
    scoped.deadlineRuleParameterDefinition.findMany({
      where: { ruleVersionId: { in: versionIds } },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
      select: { ruleVersionId: true, key: true, isRequired: true, defaultValue: true },
    }),
    scoped.deadlineMilestoneTemplate.findMany({
      where: { ruleVersionId: { in: versionIds }, isActive: true },
      orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
      select: {
        ruleVersionId: true,
        milestoneKey: true,
        name: true,
        type: true,
        generationMode: true,
        dateExpression: true,
        businessDayAdjustment: true,
      },
    }),
  ]);
  const versionById = new Map<string, CatalogVersion>();
  for (const v of versions) {
    versionById.set(v.id, {
      id: v.id,
      recurrence: v.recurrence,
      applicability: v.applicability,
      parameterDefinitions: [],
      milestoneTemplates: [],
    });
  }
  for (const p of params) versionById.get(p.ruleVersionId)?.parameterDefinitions.push(p);
  for (const m of milestones) versionById.get(m.ruleVersionId)?.milestoneTemplates.push(m);
  const catalog = new Map<string, CatalogEntry>();
  for (const rule of rules) {
    catalog.set(rule.id, {
      ruleId: rule.id,
      code: rule.code,
      name: rule.name,
      version: rule.currentVersionId ? (versionById.get(rule.currentVersionId) ?? null) : null,
    });
  }
  return catalog;
}
