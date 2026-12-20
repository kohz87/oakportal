import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { newId } from "@/lib/ids/new-id";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { ensureUniqueFieldKey } from "./ensure-unique-field-key";
import { loadFormOrThrow } from "./load-form-or-throw";
import { addRepeatSectionSchema } from "./repeat-schemas";
import { toFieldOptionsJson } from "./to-field-options-json";
import { toInputJson } from "./to-input-json";

// Adds a repeating section at the end of the form: a start marker, one sample question and an end marker. The builder then
// edits the section's settings and moves questions in and out.
export async function addRepeatSection(ctx: Ctx, input: unknown): Promise<{ startId: string }> {
  const data = parseOrThrow(addRepeatSectionSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const scoped = getScopedDb(ctx);
  const existing = await scoped.formField.findMany({ where: { formId: form.id, inputType: "repeat_start" }, select: { id: true } });
  const n = existing.length + 1;
  const startKey = await ensureUniqueFieldKey(ctx, form.id, "repeating_section_" + n);
  const sampleKey = await ensureUniqueFieldKey(ctx, form.id, "name_" + n);
  const endKey = await ensureUniqueFieldKey(ctx, form.id, "repeating_section_" + n + "_end");
  const last = await scoped.formField.findFirst({ where: { formId: form.id }, orderBy: { position: "desc" }, select: { position: true } });
  const base = last?.position ?? 0;
  const startId = newId();
  await scoped.$transaction(async (tx) => {
    const rows = [
      {
        id: startId,
        key: startKey,
        type: "PAGE_BREAK" as const,
        label: "Repeating section " + n,
        inputType: "repeat_start",
        validation: { repeatMinItems: 1, repeatAddLabel: "Add row" },
        isRequired: false,
        position: base + 1,
      },
      { id: newId(), key: sampleKey, label: "Name", type: "SHORT_TEXT" as const, inputType: null, validation: {}, isRequired: false, position: base + 2 },
      {
        id: newId(),
        key: endKey,
        type: "PAGE_BREAK" as const,
        label: "End of repeating section " + n,
        inputType: "repeat_end",
        validation: {},
        isRequired: false,
        position: base + 3,
      },
    ];
    for (const row of rows) {
      await tx.formField.create({
        data: {
          id: row.id,
          workspaceId: ctx.workspaceId,
          formId: form.id,
          type: row.type,
          label: row.label,
          key: row.key,
          inputType: row.inputType,
          validation: toInputJson(row.validation),
          isRequired: row.isRequired,
          options: toFieldOptionsJson({ stored: [], mapTo: null, presetId: null }),
          position: row.position,
        },
      });
    }
    await writeAudit(tx, ctx, {
      action: "FORM_FIELD_ADDED",
      resource: "forms",
      resourceId: form.id,
      summary: "Added a repeating section to " + form.title,
    });
  });
  return { startId };
}
