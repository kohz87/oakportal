import { writeAudit } from "@/lib/audit/write-audit";
import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { loadPartials } from "@/server/generation/load-partials";
import { fieldsBySection } from "@/lib/templates/sections/fields-by-section";
import { partialMap } from "@/lib/templates/partial-map";
import { asFieldType } from "@/lib/templates/fields/as-field-type";
import { mergeFieldSettings } from "@/lib/templates/fields/merge-field-settings";
import { parseFieldChoices } from "@/lib/templates/fields/parse-field-choices";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { WORD_TEMPLATE_EDIT_REFUSAL } from "@/lib/templates/word-template-notes";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { lockTemplate } from "./lock-template";
import { prepareTemplateWrite } from "./prepare-template-write";
import { requirePersonWriter } from "./require-person-writer";
import { requireVersionUnchanged } from "./require-version-unchanged";
import { templateInputSchema } from "./schemas";
import { writeTemplateVersion } from "./versions/write-template-version";

// Saves a template as its next version, which is kept in its history; without contentJson the stored content is kept. seenVersion is the
// version the page showed: when someone else has saved since, the save is refused. A Word template from Oakcloud
// is refused outright: its stored file record is not editor content, and saving would write an empty document over it.
export async function updateTemplate(ctx: Ctx, id: string, input: unknown, seenVersion?: number) {
  const data = parseOrThrow(templateInputSchema, input);
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "update");
  const partials = partialMap(await loadPartials(ctx));
  const row = await getScopedDb(ctx).$transaction(async (tx) => {
    await lockTemplate(tx, ctx.workspaceId, id);
    const existing = await tx.documentTemplate.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundError("Template not found.");
    if (isOakDocTemplate(existing.contentJson)) throw new ValidationError(WORD_TEMPLATE_EDIT_REFUSAL);
    requireVersionUnchanged(seenVersion, existing.version, "template");
    const doc = data.contentJson ?? (isTiptapNode(existing.contentJson) ? existing.contentJson : EMPTY_TEMPLATE_DOC);
    const prepared = prepareTemplateWrite(doc);
    // The field list is rebuilt from the text, so what was set on the Field types card is carried over by key,
    // for the fields inside its standard clauses too.
    const fieldKeys = new Set(fieldsBySection(doc, partials).map((use) => use.key));
    const settings = (Array.isArray(existing.placeholders) ? existing.placeholders : []).flatMap((entry) => {
      const record = entry as { key?: unknown; valueType?: unknown; options?: unknown; documentYear?: unknown } | null;
      const valueType = asFieldType(record?.valueType);
      const documentYear = record?.documentYear === true;
      if (typeof record?.key !== "string" || !fieldKeys.has(record.key) || !(valueType || documentYear)) return [];
      return [{ key: record.key, valueType: valueType ?? null, options: valueType ? parseFieldChoices(record.options).map((choice) => choice.value) : [], documentYear }];
    });
    const updated = await tx.documentTemplate.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        category: data.category,
        pageSize: data.pageSize,
        content: prepared.content,
        contentJson: prepared.contentJson,
        placeholders: mergeFieldSettings(prepared.placeholders, settings) as Prisma.InputJsonValue,
        version: { increment: 1 },
      },
    });
    await writeTemplateVersion(tx, ctx, { before: existing, after: updated, reason: "saved" });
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
