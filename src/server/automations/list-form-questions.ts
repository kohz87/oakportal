import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { toAnswerFields } from "@/server/forms/to-answer-fields";

// The questions of a form, for the "Only if" picker: key, label, and whether it holds an ID number (those cannot be checked). Reads only.
export async function listFormQuestions(ctx: Ctx, formId: string): Promise<{ key: string; label: string; isIdNumber: boolean }[]> {
  await requirePermission(ctx, "automations", "read");
  const fields = toAnswerFields(await getScopedDb(ctx).formField.findMany({ where: { formId }, orderBy: { position: "asc" } }));
  return fields.map((field) => ({ key: field.key, label: field.label ?? field.key, isIdNumber: field.isIdNumber }));
}
