import type { AutomationTrigger } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { TemplateLink } from "@/lib/templates/switch/links-to-move";
import { stepTemplateId } from "./step-template-id";

export type PresetUse = TemplateLink & { name: string };
export type StepUse = TemplateLink & { config: unknown; automation: { id: string; name: string; trigger: AutomationTrigger; on: boolean; revision: number } };

// Where these templates are named: the rows of presets and the document steps of automations that are not archived. Pipeline stages can
// hold template ids too, but nothing reads them and no screen sets them. The caller has checked the permission.
export async function listTemplateUsers(ctx: Ctx, templateIds: readonly string[]): Promise<{ presets: PresetUse[]; steps: StepUse[] }> {
  const db = getScopedDb(ctx);
  const [items, allSteps] = await Promise.all([
    db.documentTemplatePresetItem.findMany({ where: { templateId: { in: [...templateIds] } }, orderBy: { id: "asc" }, select: { id: true, presetId: true, templateId: true } }),
    db.automationStep.findMany({ where: { actionType: "PREPARE_DOCUMENT" }, orderBy: { id: "asc" }, select: { id: true, automationId: true, config: true } }),
  ]);
  const steps = allSteps.flatMap((step) => {
    const templateId = stepTemplateId(step.config);
    return templateId !== null && templateIds.includes(templateId) ? [{ ...step, templateId }] : [];
  });
  const [presets, automations] = await Promise.all([
    db.documentTemplatePreset.findMany({ where: { id: { in: items.map((item) => item.presetId) } }, select: { id: true, name: true } }),
    db.automation.findMany({ where: { id: { in: steps.map((step) => step.automationId) }, deletedAt: null }, select: { id: true, name: true, trigger: true, status: true, revision: true } }),
  ]);
  return {
    presets: items.flatMap(({ id, presetId, templateId }) => {
      const preset = presets.find((one) => one.id === presetId);
      return preset ? [{ id, holderId: presetId, templateId, name: preset.name }] : [];
    }),
    steps: steps.flatMap(({ id, automationId, templateId, config }) => {
      const found = automations.find((one) => one.id === automationId);
      if (!found) return [];
      const { status, ...automation } = found;
      return [{ id, holderId: id, templateId, config, automation: { ...automation, on: status === "ENABLED" } }];
    }),
  };
}
