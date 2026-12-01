import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { asJsonRecord } from "./as-json-record";
import { loadFormOrThrow } from "./load-form-or-throw";
import { setFormSaveLaterSchema } from "./schemas";
import { toInputJson } from "./to-input-json";

// Turns "clients can save and come back" on or off. The rest of the form's settings (closing date, accepting responses) are kept as they are.
export async function setFormSaveLater(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(setFormSaveLaterSchema, input);
  await requirePermission(ctx, "forms", "update");
  const before = await loadFormOrThrow(ctx, data.formId);
  const settings = { ...asJsonRecord(before.settings), saveAndContinue: data.saveAndContinue };
  return getScopedDb(ctx).$transaction(async (tx) => {
    const form = await tx.form.update({ where: { id: before.id }, data: { settings: toInputJson(settings), updatedById: ctx.userId } });
    await writeAudit(tx, ctx, {
      action: "FORM_UPDATED",
      resource: "forms",
      resourceId: form.id,
      summary: (data.saveAndContinue ? "Allowed clients to save and come back on " : "Stopped clients saving and coming back on ") + form.title,
    });
    return form;
  });
}
