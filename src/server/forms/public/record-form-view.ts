import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// Adds one to the form's view counter. Anonymous and high volume, so it is a counter and not an audited write. The form's
// updatedAt is put back as it was, so a view never makes the form look edited.
export async function recordFormView(ctx: Ctx, formId: string): Promise<void> {
  const scoped = getScopedDb(ctx);
  const row = await scoped.form.findFirst({ where: { id: formId, deletedAt: null }, select: { updatedAt: true } });
  if (!row) return;
  await scoped.form.updateMany({ where: { id: formId }, data: { viewsCount: { increment: 1 }, updatedAt: row.updatedAt } });
}
