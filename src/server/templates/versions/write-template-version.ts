import { Prisma, type DocumentTemplate } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toInputJson } from "@/lib/db/to-input-json";
import type { TemplateVersionReason } from "@/lib/templates/sections/template-version-reason";
import { loadClauseVersions } from "./load-clause-versions";

export interface TemplateVersionChange {
  // The template as it was before this change, or null when it has just been made.
  before: DocumentTemplate | null;
  // The template as the change left it, with its new version number.
  after: DocumentTemplate;
  reason: Exclude<TemplateVersionReason, "before_history">;
  // The version number a restore put back.
  restoredFrom?: number;
  // Where the text came from, for a composed or converted template.
  details?: Prisma.InputJsonObject;
}

// Keeps the version a change has just made. Every write that makes a template or raises its version calls this in the same transaction,
// so a failed save leaves no version and no version is missing. The first change to a template from before history began also keeps the
// text it replaces. Hold the template's lock (lockTemplate) when there is a before.
export async function writeTemplateVersion(tx: ScopedTx, ctx: Ctx, { before, after, reason, restoredFrom, details }: TemplateVersionChange): Promise<void> {
  const copy = async (row: DocumentTemplate) => ({
    workspaceId: ctx.workspaceId,
    templateId: row.id,
    version: row.version,
    name: row.name,
    description: row.description,
    category: row.category,
    compositionType: row.compositionType,
    pageSize: row.pageSize,
    content: row.content,
    contentJson: row.contentJson === null ? Prisma.DbNull : toInputJson(row.contentJson),
    placeholders: toInputJson(row.placeholders),
    sharePointRelativeFolderPath: row.sharePointRelativeFolderPath,
    resolutionPreset: row.resolutionPreset === null ? Prisma.DbNull : toInputJson(row.resolutionPreset),
    clauseVersions: await loadClauseVersions(tx, row.contentJson),
  });
  if (before && (await tx.documentTemplateVersion.count({ where: { templateId: before.id, version: before.version } })) === 0) {
    await tx.documentTemplateVersion.create({ data: { ...(await copy(before)), reason: "before_history" satisfies TemplateVersionReason, createdAt: before.updatedAt } });
  }
  await tx.documentTemplateVersion.create({ data: { ...(await copy(after)), reason, restoredFrom, details, savedById: ctx.userId } });
}
