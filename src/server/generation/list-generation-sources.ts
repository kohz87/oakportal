import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { findWordTemplateIds } from "@/server/templates/find-word-template-ids";
import { readPlaceholderKeys } from "./read-placeholder-keys";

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
      take: 500,
      select: { id: true, name: true, uen: true },
    }),
    findWordTemplateIds(ctx),
  ]);
  return {
    templates: templates.map((template) => ({
      id: template.id,
      name: template.name,
      category: template.category,
      placeholderKeys: readPlaceholderKeys(template.placeholders),
      wordTemplate: word.has(template.id),
    })),
    presets: presets.map((preset) => ({
      id: preset.id,
      name: preset.name,
      templateIds: presetItems.filter((item) => item.presetId === preset.id).map((item) => item.templateId),
    })),
    companies,
  };
}

