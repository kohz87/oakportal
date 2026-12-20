import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { newId } from "@/lib/ids/new-id";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertFormTitleFree } from "./assert-form-title-free";
import { duplicateFormSchema } from "./duplicate-form-schema";
import { ensureUniqueFormSlug } from "./ensure-unique-form-slug";
import { generatePublicId } from "./generate-public-id";
import { loadFormOrThrow } from "./load-form-or-throw";
import { nextCopyTitle } from "./next-copy-title";
import { slugify } from "./slugify";
import { toJsonOrDbNull } from "./to-json-or-db-null";

// Makes a draft copy of a live form under "<name> (copy)". Questions are copied as they are stored, with the same keys so
// rules keep working, and the settings are copied verbatim. Responses, drafts, uploads, counts and contact links are not copied.
// The copy is a separate form, so the record mappings on its questions stay as they are.
export async function duplicateForm(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(duplicateFormSchema, input);
  await requirePermission(ctx, "forms", "create");
  const before = await loadFormOrThrow(ctx, data.formId);
  const scoped = getScopedDb(ctx);
  return scoped.$transaction(async (tx) => {
    const live = await tx.form.findMany({ where: { workspaceId: ctx.workspaceId, deletedAt: null }, select: { title: true } });
    const title = nextCopyTitle(before.title, live.map((row) => row.title));
    await assertFormTitleFree(tx, ctx.workspaceId, title);
    const slug = await ensureUniqueFormSlug(ctx, slugify(title));
    const form = await tx.form.create({
      data: {
        id: newId(),
        workspaceId: ctx.workspaceId,
        title,
        description: before.description,
        slug,
        publicId: generatePublicId(),
        status: "DRAFT",
        tags: before.tags,
        settings: toJsonOrDbNull(before.settings),
        createdById: ctx.userId,
        updatedById: ctx.userId,
      },
    });
    const questions = await tx.formField.findMany({ where: { formId: before.id }, orderBy: { position: "asc" } });
    if (questions.length > 0) {
      const copies = questions.map((question) => {
        const copy: Record<string, unknown> = {
          ...question,
          options: toJsonOrDbNull(question.options),
          validation: toJsonOrDbNull(question.validation),
          condition: toJsonOrDbNull(question.condition),
        };
        delete copy.id;
        delete copy.createdAt;
        delete copy.updatedAt;
        return { ...copy, formId: form.id } as Prisma.FormFieldCreateManyInput;
      });
      await tx.formField.createMany({ data: copies });
    }
    await writeAudit(tx, ctx, {
      action: "FORM_DUPLICATED",
      resource: "forms",
      resourceId: form.id,
      summary: "Duplicated form " + before.title + " as " + form.title,
    });
    return form;
  });
}
