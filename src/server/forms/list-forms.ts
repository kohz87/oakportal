import type { FormStatus } from "@/generated/prisma/enums";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

type FormSort = "updated" | "created" | "name";

export interface ListFormsFilter {
  status?: FormStatus | "all";
  // Last changed first (the default), newest first, or name A to Z.
  sort?: FormSort;
}

// The workspace's forms, in the order asked (default newest change first), each with its question count. Archived forms are listed only when asked.
export async function listForms(ctx: Ctx, filter: ListFormsFilter = {}) {
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const status = filter.status && filter.status !== "all" ? filter.status : undefined;
  const sort = filter.sort ?? "updated";
  const forms = await scoped.form.findMany({
    where: { deletedAt: null, ...(status ? { status } : {}) },
    // id last, so two forms changed in the same instant keep one order from page to page.
    orderBy: [sort === "created" ? { createdAt: "desc" as const } : { updatedAt: "desc" as const }, { id: "asc" as const }],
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
  const listed = forms.map((form) => ({ ...form, fieldCount: counts.get(form.id) ?? 0 }));
  // The database sorts text by its own collation, so the name order is done here, ignoring capitals. The sort is stable, so
  // two forms with the same name stay in last-changed order.
  return sort === "name" ? listed.sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" })) : listed;
}
