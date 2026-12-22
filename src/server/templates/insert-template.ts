import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import type { PreparedTemplate } from "./prepare-template-write";
import type { TemplateInput } from "./schemas";
import { writeTemplateVersion } from "./versions/write-template-version";

// Where a template that is not started empty came from, kept with its first version; audit goes into the audit entry (ids and counts only).
type Origin = { reason: "composed"; details: Prisma.InputJsonObject; audit: Prisma.InputJsonObject };

// Inserts a template, its first version and its audit entry in the caller's transaction.
export async function insertTemplate(tx: ScopedTx, ctx: Ctx, userId: string, data: Omit<TemplateInput, "contentJson">, prepared: PreparedTemplate, origin?: Origin) {
  const row = await tx.documentTemplate.create({
    data: {
      workspaceId: ctx.workspaceId,
      name: data.name,
      description: data.description,
      category: data.category,
      pageSize: data.pageSize,
      content: prepared.content,
      contentJson: prepared.contentJson,
      placeholders: prepared.placeholders,
      createdById: userId,
    },
  });
  await writeTemplateVersion(tx, ctx, { before: null, after: row, reason: origin?.reason ?? "created", details: origin?.details });
  await writeAudit(tx, ctx, {
    action: "TEMPLATE_CREATED",
    resource: "templates",
    resourceId: row.id,
    summary: "Created template " + row.name + (origin ? " from sections" : ""),
    after: { name: row.name, category: row.category, pageSize: row.pageSize, ...origin?.audit },
  });
  return row;
}
