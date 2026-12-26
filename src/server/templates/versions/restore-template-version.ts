import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { WORD_FILE_UNREAD } from "@/lib/templates/word-template-notes";
import { lockTemplate } from "../lock-template";
import { readWordTemplateFileState } from "../read-word-template-file-state";
import { requirePersonWriter } from "../require-person-writer";
import { requireVersionUnchanged } from "../require-version-unchanged";
import { getTemplateVersion } from "./get-template-version";
import { writeTemplateVersion } from "./write-template-version";

// Puts an older version of a template back as a new version, so a restore can itself be undone. Everything a template holds comes back,
// except whether it is active. Documents and standard clauses are not touched. A Word template's old file must still be there and be
// the file that was recorded.
export async function restoreTemplateVersion(ctx: Ctx, input: { templateId: string; version: number; seenVersion?: number }): Promise<{ version: number }> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "update");
  const old = await getTemplateVersion(ctx, input.templateId, input.version);
  const file = isOakDocTemplate(old.contentJson) ? (await readWordTemplateFileState(old.contentJson)).state : "ready";
  if (file === "unread") throw new ConflictError(WORD_FILE_UNREAD);
  if (file !== "ready") {
    throw new ValidationError("The Word file of version " + old.version + " can't be found any more, so this version can't be restored.");
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    await lockTemplate(tx, ctx.workspaceId, input.templateId);
    const before = await tx.documentTemplate.findFirst({ where: { id: input.templateId, deletedAt: null } });
    if (!before) throw new NotFoundError("Template not found.");
    requireVersionUnchanged(input.seenVersion, before.version, "template");
    if (old.version === before.version) throw new ValidationError("This is already the current version.");
    const after = await tx.documentTemplate.update({
      where: { id: before.id },
      data: {
        name: old.name,
        description: old.description,
        category: old.category,
        compositionType: old.compositionType,
        pageSize: old.pageSize,
        content: old.content,
        contentJson: old.contentJson === null ? Prisma.DbNull : toInputJson(old.contentJson),
        placeholders: toInputJson(old.placeholders),
        sharePointRelativeFolderPath: old.sharePointRelativeFolderPath,
        resolutionPreset: old.resolutionPreset === null ? Prisma.DbNull : toInputJson(old.resolutionPreset),
        version: { increment: 1 },
      },
    });
    await writeTemplateVersion(tx, ctx, { before, after, reason: "restored", restoredFrom: old.version });
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_VERSION_RESTORED",
      resource: "templates",
      resourceId: after.id,
      summary: "Restored version " + old.version + " of template " + after.name,
      before: { version: before.version },
      after: { version: after.version, restoredFrom: old.version },
    });
    return { version: after.version };
  });
}
