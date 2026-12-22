import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export type MadeVersion = { id: string; name: string; isActive: boolean; madeAt: Date };

// The live Oakportal templates made from a Word template, newest first. A duplicate of one is not listed.
export async function listConversions(ctx: Ctx, wordTemplateId: string): Promise<MadeVersion[]> {
  await requirePermission(ctx, "templates", "read");
  const db = getScopedDb(ctx);
  const versions = await db.documentTemplateVersion.findMany({
    where: { reason: "converted", details: { path: ["sourceTemplateId"], equals: wordTemplateId }, template: { deletedAt: null } },
    orderBy: { createdAt: "desc" },
    select: { templateId: true, createdAt: true },
  });
  const templates = await db.documentTemplate.findMany({ where: { id: { in: versions.map((row) => row.templateId) }, deletedAt: null }, select: { id: true, name: true, isActive: true } });
  return versions.flatMap(({ templateId, createdAt }) => {
    const template = templates.find((one) => one.id === templateId);
    return template ? [{ ...template, madeAt: createdAt }] : [];
  });
}
