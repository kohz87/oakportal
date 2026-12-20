import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertFieldRemovable } from "./assert-field-removable";
import { loadFormOrThrow } from "./load-form-or-throw";
import { readRepeatSections } from "./repeat/read-repeat-sections";
import { removeRepeatSectionSchema } from "./repeat-schemas";
import { writeFieldPositions } from "./write-field-positions";

// Removes the two markers of a repeating section and keeps its questions in place. Refused while a show or hide rule reads a marker.
export async function removeRepeatSection(ctx: Ctx, input: unknown): Promise<void> {
  const data = parseOrThrow(removeRepeatSectionSchema, input);
  await requirePermission(ctx, "forms", "update");
  const form = await loadFormOrThrow(ctx, data.formId);
  const scoped = getScopedDb(ctx);
  const rows = await scoped.formField.findMany({ where: { formId: form.id }, orderBy: { position: "asc" } });
  const section = readRepeatSections(rows).find((candidate) => candidate.start.id === data.fieldId || candidate.end?.id === data.fieldId);
  // A marker with no partner (an imported or older form) is removed alone.
  const stray = rows.find((row) => row.id === data.fieldId && row.type === "PAGE_BREAK" && (row.inputType === "repeat_start" || row.inputType === "repeat_end"));
  if (!section && !stray) throw new ValidationError("That is not a repeating section marker.");
  const markers = section ? [section.start, section.end].filter((marker): marker is (typeof rows)[number] => marker !== null) : [stray!];
  const markerIds = new Set(markers.map((marker) => marker.id));
  const others = rows.filter((row) => !markerIds.has(row.id));
  for (const marker of markers) assertFieldRemovable(marker, others);
  await scoped.$transaction(async (tx) => {
    await tx.formField.deleteMany({ where: { id: { in: [...markerIds] }, formId: form.id } });
    const remaining = others.map((row) => row.id);
    await writeFieldPositions(tx, form.id, remaining);
    await writeAudit(tx, ctx, {
      action: "FORM_FIELD_REMOVED",
      resource: "forms",
      resourceId: form.id,
      summary: "Removed a repeating section from " + form.title,
    });
  });
}
