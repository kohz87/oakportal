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
      createdAt: true,
    },
  });
  if (forms.length === 0) return [];
  const grouped = await scoped.formField.groupBy({
    by: ["formId"],
    where: { formId: { in: forms.map((form) => form.id) } },
    _count: { _all: true },
  });
  const counts = new Map(grouped.map((row) => [row.formId, row._count._all]));
  return forms.map((form) => ({ ...form, fieldCount: counts.get(form.id) ?? 0 }));
}
