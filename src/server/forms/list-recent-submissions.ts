import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface RecentSubmission {
  id: string;
  formId: string;
  formTitle: string;
  respondentName: string | null;
  submittedAt: Date;
}

// The most recently completed responses across all forms, newest first.
export async function listRecentSubmissions(ctx: Ctx, take = 3): Promise<RecentSubmission[]> {
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const rows = await scoped.formSubmission.findMany({
    where: { deletedAt: null },
    orderBy: { submittedAt: "desc" },
    take,
    select: { id: true, formId: true, respondentName: true, submittedAt: true },
  });
  if (rows.length === 0) return [];
  const forms = await scoped.form.findMany({
    where: { id: { in: rows.map((row) => row.formId) } },
    select: { id: true, title: true },
  });
  const titles = new Map(forms.map((form) => [form.id, form.title]));
  return rows.map((row) => ({ ...row, formTitle: titles.get(row.formId) ?? "Form" }));
}
