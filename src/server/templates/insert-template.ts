import type { DocumentTemplate, Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toInputJson } from "@/lib/db/to-input-json";
import type { TemplateInput } from "./schemas";
import { writeTemplateVersion } from "./versions/write-template-version";

// What is stored of a template's text. contentJson is left out for an old template that only has HTML.
type Stored = { content: string; contentJson?: Prisma.InputJsonValue; placeholders: Prisma.InputJsonValue };

// Where a template that is not started empty came from. details stay with its first version; audit goes into the audit entry (ids and counts
// only). like: the template whose folder, resolution preset and way of composing it takes over.
type Origin = {
  reason: "composed" | "converted" | "duplicated";
  details: Prisma.InputJsonObject;
  isActive: boolean;
  like?: Pick<DocumentTemplate, "compositionType" | "sharePointRelativeFolderPath" | "resolutionPreset">;
  audit: { action: "TEMPLATE_CREATED" | "TEMPLATE_CONVERTED" | "TEMPLATE_DUPLICATED"; summary: string; before?: Prisma.InputJsonObject; after?: Prisma.InputJsonObject };
};

// Inserts a template, its first version and its audit entry in the caller's transaction. Every template is made here.
export async function insertTemplate(tx: ScopedTx, ctx: Ctx, userId: string, data: Omit<TemplateInput, "contentJson">, stored: Stored, origin?: Origin) {
  const like = origin?.like;
  const row = await tx.documentTemplate.create({
    data: {
      workspaceId: ctx.workspaceId,
      name: data.name,
      description: data.description,
      category: data.category,
      pageSize: data.pageSize,
      content: stored.content,
      contentJson: stored.contentJson,
      placeholders: stored.placeholders,
      ...(like ? { compositionType: like.compositionType, sharePointRelativeFolderPath: like.sharePointRelativeFolderPath, resolutionPreset: like.resolutionPreset === null ? undefined : toInputJson(like.resolutionPreset) } : {}),
      ...(origin ? { isActive: origin.isActive } : {}),
      createdById: userId,
    },
  });
  await writeTemplateVersion(tx, ctx, { before: null, after: row, reason: origin?.reason ?? "created", details: origin?.details });
  await writeAudit(tx, ctx, {
    action: origin?.audit.action ?? "TEMPLATE_CREATED",
    resource: "templates",
    resourceId: row.id,
    summary: origin?.audit.summary ?? "Created template " + row.name,
    before: origin?.audit.before,
    after: { name: row.name, category: row.category, pageSize: row.pageSize, ...(row.isActive ? {} : { isActive: false }), ...origin?.audit.after },
  });
  return row;
}
