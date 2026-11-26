import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";

// One form with its questions in position order. Relations cannot be included through the scoped client.
export async function getForm(ctx: Ctx, formId: string) {
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const form = await scoped.form.findFirst({ where: { id: formId, deletedAt: null } });
  if (!form) throw new NotFoundError("Form not found");
  const fields = await scoped.formField.findMany({ where: { formId: form.id }, orderBy: { position: "asc" } });
  return { ...form, fields };
}
