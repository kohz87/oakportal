import type { FormStatus } from "@/generated/prisma/enums";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface ListFormsFilter {
  status?: FormStatus | "all";
}

// The workspace's forms, newest change first, each with its question count. Archived forms are listed only when asked.
export async function listForms(ctx: Ctx, filter: ListFormsFilter = {}) {
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const status = filter.status && filter.status !== "all" ? filter.status : undefined;
  const forms = await scoped.form.findMany({
    where: { deletedAt: null, ...(status ? { status } : {}) },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      slug: true,
      publicId: true,
      status: true,
      tags: true,
      submissionsCount: true,
      updatedAt: true,
    },
  });
  if (forms.length === 0) return [];
  const questions = await scoped.formField.findMany({
    where: { formId: { in: forms.map((form) => form.id) } },
    select: { formId: true },
  });
  const counts = new Map<string, number>();
  for (const question of questions) counts.set(question.formId, (counts.get(question.formId) ?? 0) + 1);
  return forms.map((form) => ({ ...form, fieldCount: counts.get(form.id) ?? 0 }));
}
