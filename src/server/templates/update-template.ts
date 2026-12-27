import { writeAudit } from "@/lib/audit/write-audit";
import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { keepFieldSettings } from "@/lib/templates/fields/keep-field-settings";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { readLetter } from "@/lib/templates/letter/read-letter";
import { questionSettings } from "@/lib/templates/own-sections/question-settings";
import { WORD_TEMPLATE_EDIT_REFUSAL } from "@/lib/templates/word-template-notes";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertLinkedPrint } from "./assert-linked-print";
import { lockTemplate } from "./lock-template";
import { prepareTemplateSave } from "./prepare-template-save";
import { requirePersonWriter } from "./require-person-writer";
import { requireTemplateWords } from "./require-template-words";
import { requireVersionUnchanged } from "./require-version-unchanged";
import { templateInputSchema } from "./schemas";
import { templateAsSections } from "./template-as-sections";
import { writeTemplateVersion } from "./versions/write-template-version";

// Saves a template as its next version, which is kept in its history; without contentJson the stored content is kept, also one from before the editor, and no text takes its words away (require-template-words.ts). seenVersion is the
// version the page showed: when someone else has saved since, the save is refused. A Word template from Oakcloud
// is refused outright: its stored file record is not editor content, and saving would write an empty document over it.
// allSections: contentJson holds the resolutions the template used to start with as sections of its own (template-as-sections.ts), so that they are no list beside it any more.
export async function updateTemplate(ctx: Ctx, id: string, input: unknown, seenVersion?: number, { allSections = false }: { allSections?: boolean } = {}) {
  const data = parseOrThrow(templateInputSchema, input);
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "update");
  const row = await getScopedDb(ctx).$transaction(async (tx) => {
    await lockTemplate(tx, ctx.workspaceId, id);
    const existing = await tx.documentTemplate.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new NotFoundError("Template not found.");
    if (isOakDocTemplate(existing.contentJson)) throw new ValidationError(WORD_TEMPLATE_EDIT_REFUSAL);
    requireVersionUnchanged(seenVersion, existing.version, "template");
    const before = data.contentJson ? await templateAsSections(ctx, existing) : null;
    if (data.contentJson && before) await requireTemplateWords(ctx, data.contentJson, before, allSections, tx);
    const doc = data.contentJson ?? (isTiptapNode(existing.contentJson) ? readLetter(existing.contentJson) : null);
    // Without a text from the editor there is nothing to make again: the words stay as they are stored.
    if (data.contentJson) await assertLinkedPrint(ctx, data.contentJson, tx);
    const prepared = doc && (await prepareTemplateSave(ctx, doc, tx, existing.contentJson));
    const turned = allSections && before && prepared && existing.resolutionPreset !== null ? questionSettings(before.placeholders, prepared.placeholders.map((one) => String((one as { key: unknown }).key))) : null;
    const updated = await tx.documentTemplate.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        category: data.category,
        pageSize: data.pageSize,
        ...(prepared
          ? {
              content: prepared.content,
              contentJson: prepared.contentJson,
              placeholders: keepFieldSettings(prepared.placeholders, [...(turned ?? []), ...(Array.isArray(existing.placeholders) ? existing.placeholders : [])]) as Prisma.InputJsonValue,
            }
          : {}),
        ...(turned ? { resolutionPreset: Prisma.DbNull } : {}),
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
