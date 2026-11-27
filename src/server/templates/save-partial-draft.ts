import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { prepareTemplateWrite } from "./prepare-template-write";
import { requirePersonWriter } from "./require-person-writer";
import { partialInputSchema } from "./schemas";

// Keeps an unpublished edit beside the published partial (one draft per partial; saving again replaces it).
// The published partial, its version and the templates that use it do not change; generation reads only the published wording.
export async function savePartialDraft(ctx: Ctx, partialId: string, input: unknown) {
  const data = parseOrThrow(partialInputSchema, input);
  const userId = requirePersonWriter(ctx);
  await requirePermission(ctx, "partials", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const partial = await tx.templatePartial.findFirst({ where: { id: partialId, deletedAt: null }, select: { id: true, name: true, version: true } });
    if (!partial) throw new NotFoundError("Partial not found.");
    const fields = {
      name: data.name,
      displayName: data.displayName,
      description: data.description,
      category: data.category,
      contentJson: prepareTemplateWrite(data.contentJson ?? EMPTY_TEMPLATE_DOC).contentJson,
      savedById: userId,
    };
    const existing = await tx.templatePartialDraft.findFirst({ where: { partialId: partial.id }, select: { id: true } });
    const row = existing
      ? await tx.templatePartialDraft.update({ where: { id: existing.id }, data: fields })
      : await tx.templatePartialDraft.create({ data: { ...fields, workspaceId: ctx.workspaceId, partialId: partial.id } });
    await writeAudit(tx, ctx, {
      action: "PARTIAL_DRAFT_SAVED",
      resource: "partials",
      resourceId: partial.id,
      summary: "Saved a draft of partial " + partial.name,
      after: { publishedVersion: partial.version, draftName: row.name },
    });
    return row;
  });
}
