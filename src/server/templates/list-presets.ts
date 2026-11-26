import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";

// Presets with their template ids in order. Used by batch generation and the presets list.
export async function listPresets(ctx: Ctx) {
  await requirePermission(ctx, "templates", "read");
  const db = getScopedDb(ctx);
  const [presets, items] = await Promise.all([
    db.documentTemplatePreset.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, updatedAt: true } }),
    db.documentTemplatePresetItem.findMany({
      orderBy: { displayOrder: "asc" },
      select: { presetId: true, templateId: true, displayOrder: true },
    }),
  ]);
  return presets.map((preset) => ({
    ...preset,
    templateIds: items.filter((item) => item.presetId === preset.id).map((item) => item.templateId),
  }));
}
