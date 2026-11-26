import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { prepareTemplateWrite } from "./prepare-template-write";
import { requirePersonWriter } from "./require-person-writer";
import { templateInputSchema } from "./schemas";

// Saves a template. The version goes up by one; without contentJson the stored content is kept.
export async function updateTemplate(ctx: Ctx, id: string, input: unknown) {
  const data = parseOrThrow(templateInputSchema, input);
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "update");
  const row = await getScopedDb(ctx).$transaction(async (tx) => {
    const existing = await tx.documentTemplate.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundError("Template not found.");
    const doc = data.contentJson ?? (isTiptapNode(existing.contentJson) ? existing.contentJson : EMPTY_TEMPLATE_DOC);
    const prepared = prepareTemplateWrite(doc);
    const updated = await tx.documentTemplate.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        category: data.category,
        pageSize: data.pageSize,
        content: prepared.content,
        contentJson: prepared.contentJson,
        placeholders: prepared.placeholders,
        version: { increment: 1 },
      },
    });
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_UPDATED",
      resource: "templates",
      resourceId: id,
      summary: "Saved template " + updated.name,
      before: { name: existing.name, category: existing.category, version: existing.version },
      after: { name: updated.name, category: updated.category, version: updated.version },
    });
    return updated;
  });
  return { kind: "done", value: row } satisfies WriteResult<typeof row>;
}
