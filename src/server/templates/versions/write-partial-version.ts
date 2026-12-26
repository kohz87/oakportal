import { Prisma, type TemplatePartial } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toInputJson } from "@/lib/db/to-input-json";
import type { TemplateVersionReason } from "@/lib/templates/sections/template-version-reason";
import { loadClauseVersions } from "./load-clause-versions";

export interface PartialVersionChange {
  // The section as it was before this change, or null when it has just been made.
  before: TemplatePartial | null;
  after: TemplatePartial;
  reason: Exclude<TemplateVersionReason, "before_history">;
  // The version number a restore put back.
  restoredFrom?: number;
}

// Keeps the published version of a section of the library that a change has just made; the same rules as writeTemplateVersion. An unpublished
// draft is not a version. Hold the section's lock (lockPartial) when there is a before.
export async function writePartialVersion(tx: ScopedTx, ctx: Ctx, { before, after, reason, restoredFrom }: PartialVersionChange): Promise<void> {
  const copy = async (row: TemplatePartial) => ({
    workspaceId: ctx.workspaceId,
    partialId: row.id,
    version: row.version,
    name: row.name,
    displayName: row.displayName,
    header: row.header,
    description: row.description,
    category: row.category,
    content: row.content,
    contentJson: row.contentJson === null ? Prisma.DbNull : toInputJson(row.contentJson),
    placeholders: toInputJson(row.placeholders),
    settings: row.settings === null ? Prisma.DbNull : toInputJson(row.settings),
    clauseVersions: await loadClauseVersions(tx, row.contentJson),
  });
  if (before && (await tx.templatePartialVersion.count({ where: { partialId: before.id, version: before.version } })) === 0) {
    await tx.templatePartialVersion.create({ data: { ...(await copy(before)), reason: "before_history" satisfies TemplateVersionReason, createdAt: before.updatedAt } });
  }
  await tx.templatePartialVersion.create({ data: { ...(await copy(after)), reason, restoredFrom, savedById: ctx.userId } });
}
