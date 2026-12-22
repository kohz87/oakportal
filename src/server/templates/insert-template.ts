import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { PreparedTemplate } from "./prepare-template-write";
import type { TemplateInput } from "./schemas";
import { writeTemplateVersion } from "./versions/write-template-version";

// Inserts a template, its first version and its audit entry in one transaction.
export async function insertTemplate(ctx: Ctx, userId: string, data: TemplateInput, prepared: PreparedTemplate) {
  return getScopedDb(ctx).$transaction(async (tx) => {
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
    await writeTemplateVersion(tx, ctx, { before: null, after: row, reason: "created" });
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_CREATED",
      resource: "templates",
      resourceId: row.id,
      summary: "Created template " + row.name,
      after: { name: row.name, category: row.category, pageSize: row.pageSize },
    });
    return row;
  });
}
