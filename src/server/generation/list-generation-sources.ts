import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { findWordTemplateStates } from "@/server/templates/find-word-template-states";
import { askedFieldKeys } from "./asked-field-keys";

// What the Generate wizard offers: active templates with their placeholder keys, presets and companies.
export async function listGenerationSources(ctx: Ctx) {
  await requirePermission(ctx, "templates", "read");
  await requirePermission(ctx, "companies", "read");
  const db = getScopedDb(ctx);
  const [templates, presets, presetItems, companies, word] = await Promise.all([
    db.documentTemplate.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, category: true, placeholders: true },
    }),
    db.documentTemplatePreset.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.documentTemplatePresetItem.findMany({
      orderBy: { displayOrder: "asc" },
      select: { presetId: true, templateId: true },
    }),
    db.company.findMany({
      where: { deletedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true, uen: true },
    }),
    findWordTemplateStates(ctx),
  ]);
  return {
    templates: templates.map((template) => {
      // A Word template's per-person questions are asked person by person, and picked people supply their own details.
      const placeholderKeys = askedFieldKeys(template.placeholders, word.get(template.id) ?? null);
      return {
      id: template.id,
      name: template.name,
      category: template.category,
      placeholderKeys,
      fieldSpecs: readFieldSpecs(template.placeholders, placeholderKeys),
      wordTemplate: word.has(template.id),
      wordFileMissing: word.has(template.id) && word.get(template.id)?.fileReady === false,
      // An engagement letter is made for an agreement (Money > Agreements), not in this wizard.
      wordNeeds: [...(word.get(template.id)?.needs ?? []), ...(word.get(template.id)?.needsAgreement ? ["an agreement (use New agreement)"] : [])],
      };
    }),
    presets: presets.map((preset) => ({
      id: preset.id,
      name: preset.name,
      templateIds: presetItems.filter((item) => item.presetId === preset.id).map((item) => item.templateId),
    })),
    companies,
  };
}

