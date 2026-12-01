import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { newId } from "@/lib/ids/new-id";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertFormTitleFree } from "./assert-form-title-free";
import { createFormSchema } from "./schemas";
import { ensureUniqueFormSlug } from "./ensure-unique-form-slug";
import { generatePublicId } from "./generate-public-id";
import { slugify } from "./slugify";

// Creates an unpublished form with a fresh public id. Nothing is public until the form is published.
export async function createForm(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(createFormSchema, input);
  await requirePermission(ctx, "forms", "create");
  const slug = await ensureUniqueFormSlug(ctx, slugify(data.title));
  const id = newId();
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertFormTitleFree(tx, ctx.workspaceId, data.title);
    const form = await tx.form.create({
      data: {
        id,
        workspaceId: ctx.workspaceId,
        title: data.title,
        description: data.description ?? null,
        slug,
        publicId: generatePublicId(),
        status: "DRAFT",
        tags: data.tags,
        createdById: ctx.userId,
        updatedById: ctx.userId,
      },
    });
    await writeAudit(tx, ctx, {
      action: "FORM_CREATED",
      resource: "forms",
      resourceId: form.id,
      summary: "Created form " + form.title,
    });
    return form;
  });
}
