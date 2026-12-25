import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { conversionCheck, type ConversionCheck } from "@/lib/templates/oak-doc/to-tiptap/conversion-check";
import { FIRST_EXACT_CONVERTER } from "@/lib/templates/oak-doc/to-tiptap/converter-version";

// The live templates made from Word by a converter that printed dates whole and lost capitals, without those somebody has corrected by hand and closed. which: one template, or all that are on.
export async function findOlderConversions(ctx: Ctx, which: { id: string } | { isActive: true }): Promise<Map<string, ConversionCheck>> {
  await requirePermission(ctx, "templates", "read");
  const db = getScopedDb(ctx);
  const converted = { reason: "converted", template: { ...which, deletedAt: null } };
  // The newer ones are taken away, because one from before the number was kept has none to compare.
  const [all, exact] = await Promise.all([
    db.documentTemplateVersion.findMany({ where: converted, select: { templateId: true } }),
    db.documentTemplateVersion.findMany({ where: { ...converted, details: { path: ["converter"], gte: FIRST_EXACT_CONVERTER } }, select: { templateId: true } }),
  ]);
  const newer = new Set(exact.map((row) => row.templateId));
  const ids = [...new Set(all.map((row) => row.templateId))].filter((id) => !newer.has(id));
  if (ids.length === 0) return new Map();
  const versions = await db.documentTemplateVersion.findMany({ where: { templateId: { in: ids } }, orderBy: { version: "asc" }, select: { templateId: true, version: true, reason: true, restoredFrom: true } });
  const checks = ids.map((id) => [id, conversionCheck(versions.filter((row) => row.templateId === id))] as const);
  return new Map(checks.filter(([, check]) => check !== "closed"));
}
