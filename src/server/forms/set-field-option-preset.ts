import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertChoicesMappable } from "./assert-choices-mappable";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { readOptionsColumn } from "@/server/forms/read-options-column";
import { toFieldOptionsJson } from "./to-field-options-json";
import { loadFieldOrThrow } from "./load-field-or-throw";
import { loadFormOrThrow } from "./load-form-or-throw";
import { readPresetOptions } from "./read-preset-options";
import { readStoredList } from "@/lib/forms/options/read-stored-list";
import { setFieldOptionPresetSchema } from "./schemas";

// Fills a choice question from a preset list (copying its entries), or detaches the question from its preset.
export async function setFieldOptionPreset(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(setFieldOptionPresetSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const field = await loadFieldOrThrow(ctx, form.id, data.fieldId);
  const current = readOptionsColumn(field.options);
  let next = { stored: readStoredList(field.options), mapTo: current.mapTo, presetId: null as string | null };
  if (data.presetId) {
    const preset = await getScopedDb(ctx).formOptionPreset.findFirst({ where: { id: data.presetId } });
    if (!preset) throw new NotFoundError("That list was not found.");
    next = { ...next, presetId: preset.id, stored: readPresetOptions(preset.options) };
    if (next.mapTo) assertChoicesMappable(readFieldOptions(next.stored), field.type);
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const updated = await tx.formField.update({ where: { id: field.id }, data: { options: toFieldOptionsJson(next) } });
    await writeAudit(tx, ctx, {
      action: "FORM_FIELD_PRESET_SET",
      resource: "forms",
      resourceId: form.id,
      summary: "Changed the option list for a question on " + form.title,
    });
    return updated;
  });
}
